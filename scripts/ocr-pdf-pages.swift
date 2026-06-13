import Foundation
import PDFKit
import Vision
import AppKit

func ocrPage(at pdfPath: String) -> String {
    let url = URL(fileURLWithPath: pdfPath)
    guard let doc = PDFDocument(url: url), let page = doc.page(at: 0) else {
        return ""
    }

    let pageRect = page.bounds(for: .mediaBox)
    let scale: CGFloat = 2.0
    let width = Int(pageRect.width * scale)
    let height = Int(pageRect.height * scale)
    let colorSpace = CGColorSpaceCreateDeviceRGB()

    guard let ctx = CGContext(
        data: nil,
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else {
        return ""
    }

    ctx.setFillColor(NSColor.white.cgColor)
    ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
    ctx.scaleBy(x: scale, y: scale)
    page.draw(with: .mediaBox, to: ctx)

    guard let image = ctx.makeImage() else {
        return ""
    }

    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false

    let handler = VNImageRequestHandler(cgImage: image, options: [:])
    do {
        try handler.perform([request])
        let observations = request.results ?? []
        let lines = observations.compactMap { $0.topCandidates(1).first?.string }
        return lines.joined(separator: "\n")
    } catch {
        return ""
    }
}

let paths = Array(CommandLine.arguments.dropFirst())
var result: [String: String] = [:]

for path in paths {
    result[path] = ocrPage(at: path)
}

if let data = try? JSONSerialization.data(withJSONObject: result, options: []),
   let json = String(data: data, encoding: .utf8) {
    print(json)
} else {
    print("{}")
}
