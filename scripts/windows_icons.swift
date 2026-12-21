// Run from repository root with swift scripts/windows_icons.swift
import Cocoa
let src = NSImage(contentsOfFile: "src/assets/Round.icns")!.representations
    .max { $0.pixelsWide < $1.pixelsWide }!.cgImage(forProposedRect:nil, context:nil, hints:nil)!
precondition(src.width >= 1024)
let sizes = [256,192,160,128,96,80,72,64,56,48,40,32,28,24,20,16]
var header = Data([0,0,1,0,UInt8(sizes.count),0])
var frames = Data()
func append32(_ n: Int) {
    withUnsafeBytes(of: UInt32(n).littleEndian) { header.append(contentsOf: $0) }
}
for n in sizes {
    let ctx = CGContext(data:nil, width:n, height:n, bitsPerComponent:8, bytesPerRow:0,
        space:CGColorSpace(name:CGColorSpace.sRGB)!, bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.interpolationQuality = .high
    ctx.draw(src, in:CGRect(x:0,y:0,width:n,height:n))
    let png = NSBitmapImageRep(cgImage:ctx.makeImage()!).representation(using:.png,properties:[:])!
    if n == 256 { try png.write(to:URL(fileURLWithPath:"src-tauri/icons/icon.png")) }
    let size = UInt8(n % 256)
    header.append(contentsOf:[size,size,0,0,1,0,32,0])
    append32(png.count)
    append32(6 + 16 * sizes.count + frames.count)
    frames.append(png)
}
try (header + frames).write(to:URL(fileURLWithPath:"src-tauri/icons/icon.ico"))
