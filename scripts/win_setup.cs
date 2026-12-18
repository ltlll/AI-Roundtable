using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;

static class SetupProgram {
    [STAThread]
    static void Main() {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new SetupForm());
    }
}

sealed class SetupForm : Form {
    readonly TextBox pathBox = new TextBox();
    readonly CheckBox desktopBox = new CheckBox();
    readonly CheckBox launchBox = new CheckBox();
    readonly Label statusLabel = new Label();
    readonly Button installBtn = new Button();
    readonly Button browseBtn = new Button();

    public SetupForm() {
        Text = "AI 圆桌 4 安装向导";
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(480, 260);
        Font = new Font("Microsoft YaHei UI", 9.5f);

        var title = new Label {
            Text = "安装 AI 圆桌 4 (v4.0.0)",
            Font = new Font("Microsoft YaHei UI", 13f, FontStyle.Bold),
            Location = new Point(22, 18),
            AutoSize = true
        };
        var sub = new Label {
            Text = "将安装主程序、内嵌 Python 运行时与后端服务到以下目录：",
            Location = new Point(22, 52),
            AutoSize = true
        };

        string defaultDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Programs", "AI-Roundtable-4"
        );
        pathBox.Text = defaultDir;
        pathBox.Location = new Point(22, 82);
        pathBox.Size = new Size(348, 26);

        browseBtn.Text = "浏览...";
        browseBtn.Location = new Point(378, 81);
        browseBtn.Size = new Size(80, 28);
        browseBtn.Click += (s, e) => {
            using (var dlg = new FolderBrowserDialog()) {
                dlg.SelectedPath = pathBox.Text;
                if (dlg.ShowDialog(this) == DialogResult.OK) {
                    pathBox.Text = Path.Combine(dlg.SelectedPath, "AI-Roundtable-4");
                }
            }
        };

        desktopBox.Text = "创建桌面快捷方式";
        desktopBox.Checked = true;
        desktopBox.Location = new Point(22, 122);
        desktopBox.AutoSize = true;

        launchBox.Text = "安装完成后立即启动 AI 圆桌 4";
        launchBox.Checked = true;
        launchBox.Location = new Point(22, 150);
        launchBox.AutoSize = true;

        statusLabel.Text = "准备就绪";
        statusLabel.Location = new Point(22, 186);
        statusLabel.Size = new Size(436, 22);
        statusLabel.ForeColor = Color.FromArgb(60, 90, 140);

        installBtn.Text = "开始安装";
        installBtn.Location = new Point(348, 214);
        installBtn.Size = new Size(110, 32);
        installBtn.Click += async (s, e) => await RunInstall();

        Controls.AddRange(new Control[] {
            title, sub, pathBox, browseBtn, desktopBox, launchBox, statusLabel, installBtn
        });
    }

    async Task RunInstall() {
        string targetDir = pathBox.Text.Trim();
        if (string.IsNullOrEmpty(targetDir)) {
            MessageBox.Show(this, "请选择安装目录。", "提示", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }
        installBtn.Enabled = false;
        browseBtn.Enabled = false;
        pathBox.Enabled = false;
        statusLabel.Text = "正在解压并安装，请稍候...";

        try {
            string exePath = await Task.Run(() => InstallFiles(targetDir, desktopBox.Checked));
            statusLabel.Text = "安装完成！";
            if (launchBox.Checked && File.Exists(exePath)) {
                Process.Start(new ProcessStartInfo(exePath) { WorkingDirectory = targetDir, UseShellExecute = true });
            } else {
                MessageBox.Show(this, "AI 圆桌 4 已安装到：\n" + targetDir, "安装完成", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            Close();
        } catch (Exception ex) {
            statusLabel.Text = "安装失败";
            MessageBox.Show(this, "安装失败：\n" + ex.Message, "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            installBtn.Enabled = true;
            browseBtn.Enabled = true;
            pathBox.Enabled = true;
        }
    }

    static string InstallFiles(string targetDir, bool createDesktop) {
        foreach (var p in Process.GetProcessesByName("AI-Roundtable")) {
            try { p.Kill(); p.WaitForExit(3000); } catch { }
        }
        Directory.CreateDirectory(targetDir);

        string tempZip = Path.Combine(Path.GetTempPath(), "airt_setup_" + Guid.NewGuid().ToString("N") + ".zip");
        string tempExtract = Path.Combine(Path.GetTempPath(), "airt_extract_" + Guid.NewGuid().ToString("N"));
        try {
            using (var res = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip")) {
                if (res == null) throw new InvalidOperationException("安装包内缺少 payload.zip");
                using (var fs = File.Create(tempZip)) res.CopyTo(fs);
            }
            ZipFile.ExtractToDirectory(tempZip, tempExtract);
            string inner = Path.Combine(tempExtract, "AI-Roundtable-4");
            string srcRoot = Directory.Exists(inner) ? inner : tempExtract;
            CopyDir(srcRoot, targetDir);
        } finally {
            try { if (File.Exists(tempZip)) File.Delete(tempZip); } catch { }
            try { if (Directory.Exists(tempExtract)) Directory.Delete(tempExtract, true); } catch { }
        }

        string exePath = Path.Combine(targetDir, "AI-Roundtable.exe");
        string startMenu = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.Programs),
            "AI 圆桌 4.lnk"
        );
        CreateShortcut(startMenu, exePath, targetDir);
        if (createDesktop) {
            string desktop = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                "AI 圆桌 4.lnk"
            );
            CreateShortcut(desktop, exePath, targetDir);
        }

        string uninstallBat = Path.Combine(targetDir, "Uninstall.bat");
        string desktopLnk = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
            "AI 圆桌 4.lnk"
        );
        string batContent = string.Join("\r\n", new[] {
            "@echo off",
            "taskkill /F /IM AI-Roundtable.exe >nul 2>&1",
            "del /F /Q \"" + startMenu + "\" >nul 2>&1",
            "del /F /Q \"" + desktopLnk + "\" >nul 2>&1",
            "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\AIRoundtable4\" /f >nul 2>&1",
            "start \"\" /b cmd /c \"timeout /t 1 /nobreak >nul & rmdir /s /q \\\"" + targetDir + "\\\"\""
        });
        File.WriteAllText(uninstallBat, batContent, Encoding.Default);

        using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\AIRoundtable4")) {
            if (key != null) {
                key.SetValue("DisplayName", "AI 圆桌 4");
                key.SetValue("DisplayVersion", "4.0.0");
                key.SetValue("Publisher", "AI Roundtable");
                key.SetValue("InstallLocation", targetDir);
                key.SetValue("DisplayIcon", exePath);
                key.SetValue("UninstallString", "cmd.exe /c \"" + uninstallBat + "\"");
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
        }
        return exePath;
    }

    static void CopyDir(string src, string dst) {
        Directory.CreateDirectory(dst);
        foreach (string file in Directory.GetFiles(src)) {
            File.Copy(file, Path.Combine(dst, Path.GetFileName(file)), true);
        }
        foreach (string dir in Directory.GetDirectories(src)) {
            CopyDir(dir, Path.Combine(dst, Path.GetFileName(dir)));
        }
    }

    static void CreateShortcut(string lnkPath, string targetExe, string workDir) {
        string ps = "$s=(New-Object -ComObject WScript.Shell).CreateShortcut('" + lnkPath.Replace("'", "''") + "');" +
                    "$s.TargetPath='" + targetExe.Replace("'", "''") + "';" +
                    "$s.WorkingDirectory='" + workDir.Replace("'", "''") + "';" +
                    "$s.Save()";
        var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -Command \"" + ps + "\"") {
            CreateNoWindow = true,
            UseShellExecute = false
        };
        using (var p = Process.Start(psi)) { p.WaitForExit(10000); }
    }
}
