#![cfg_attr(target_os = "windows", windows_subsystem = "windows")]
use serde_json::{Value,json};
use std::{env,io::{BufRead,BufReader,Write},net::TcpStream,process::{Command,Stdio,Child},sync::Mutex};
use tauri::{Manager,WebviewWindow};

struct Worker(Mutex<Option<Child>>);

// OpenSSH launches the same executable in askpass mode. Only the parent broker
// knows the per-process nonce. No password is written to a script or argv.
fn askpass(port:u16) -> std::io::Result<()> {
    let mut sock=TcpStream::connect(("127.0.0.1",port))?;
    let req=json!({"key":env::var("ROUND_NONCE").unwrap_or_default(),
        "prompt":env::args().nth(1).unwrap_or_default(),
        "confirm":env::var("SSH_ASKPASS_PROMPT").unwrap_or_default()=="confirm"});
    writeln!(sock,"{}",req)?;
    let mut answer=String::new();
    BufReader::new(sock).read_line(&mut answer)?;
    if answer.is_empty(){std::process::exit(1)}
    print!("{}",answer);
    Ok(())
}

fn spawn_worker(window:WebviewWindow)->Result<Child,String>{
    let exe=env::current_exe().map_err(|e|e.to_string())?;
    let dir=exe.parent().unwrap();
    let mut backend=if cfg!(windows){dir.join("backend")}else{dir.join("../Resources/backend")};
    if !backend.join("bridge.py").is_file() && cfg!(debug_assertions){
        backend=std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../src");
    }
    let mut command=if cfg!(windows){Command::new(dir.join("runtime/python.exe"))}else{
        let bin=["/opt/homebrew/bin/python3","/usr/local/bin/python3","/usr/bin/python3"]
            .into_iter().find(|s|std::path::Path::new(s).is_file()).ok_or("请安装 Python 3")?;
        Command::new(bin)
    };
    #[cfg(windows)] { use std::os::windows::process::CommandExt; command.creation_flags(0x08000000); }
    let mut child=command.args(["-I","-B","-u","-X","utf8"]).arg(backend.join("bridge.py"))
        .env("ROUND_EXE",exe).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null())
        .spawn().map_err(|e|format!("无法启动 Python 运行时：{}",e))?;
    let stdout=child.stdout.take().unwrap();
    std::thread::spawn(move || {
        for line in BufReader::new(stdout).lines().map_while(Result::ok){
            if let Ok(v)=serde_json::from_str::<Value>(&line){
                if window.eval(format!("window.roundEvent({})",v)).is_err(){break}
            }
        }
        let _=window.eval("window.roundEvent({op:'fatal',msg:'后台已退出，请检查 Python 运行时并重启 V4。'})");
    });
    Ok(child)
}

#[tauri::command]
fn dispatch(window:WebviewWindow,state:tauri::State<Worker>,message:Value)->Result<(),String>{
    let mut guard=state.0.lock().map_err(|_|"服务繁忙")?;
    if guard.is_none(){*guard=Some(spawn_worker(window)?)}
    let input=guard.as_mut().unwrap().stdin.as_mut().ok_or("后台已关闭")?;
    writeln!(input,"{}",message).map_err(|e|e.to_string())
}
fn main(){
    if let Ok(port)=env::var("ROUND_ASK_PORT"){
        if port.parse::<u16>().ok().and_then(|n|askpass(n).ok()).is_none(){std::process::exit(1)}
        return
    }
    tauri::Builder::default().manage(Worker(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![dispatch])
        .on_window_event(|window,event|{
            if matches!(event,tauri::WindowEvent::Destroyed){
                if let Some(mut p)=window.state::<Worker>().0.lock().unwrap().take(){drop(p.stdin.take());let _=p.wait();}
            }
        })
        .run(tauri::generate_context!()).expect("Unable to start AI Roundtable");
}
