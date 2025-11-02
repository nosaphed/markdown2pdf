import jsPDF from "jspdf";
import { marked } from "marked";
import { markedHighlight } from "marked-highlight";
import hljs from "highlight.js";

// Setup Markdown renderer + syntax highlighting modern
marked.use(
    markedHighlight({
        langPrefix: "hljs language-",
        highlight(code, lang) {
            const language = hljs.getLanguage(lang) ? lang : "plaintext";
            return hljs.highlight(code, { language }).value;
        },
    })
);

/**
 * Sanitizer untuk mengganti warna CSS modern (lab(), lch(), oklch(), dll)
 * agar html2canvas tidak gagal memprosesnya.
 * Memastikan semua teks dirender sebagai hitam terlebih dahulu.
 */
function fixUnsupportedColors(element: HTMLElement) {
    const elements = element.querySelectorAll("*");
    const unsupportedColorFunctions = ['lab(', 'lch(', 'oklch(', 'oklab(', 'color(', 'hwb('];

    elements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        const style = window.getComputedStyle(el);
        const color = style.color;
        const bg = style.backgroundColor;
        const borderColor = style.borderColor;

        // Validasi dan perbaiki warna teks
        let needsColorFix = false;
        for (const colorFunc of unsupportedColorFunctions) {
            if (color.includes(colorFunc)) {
                needsColorFix = true;
                break;
            }
        }

        // Paksa semua teks menjadi hitam jika menggunakan fungsi warna tidak didukung
        if (needsColorFix || color === 'rgba(0, 0, 0, 0)' || color === 'transparent') {
            htmlEl.style.color = "#000000";
        }

        // Validasi dan perbaiki warna background
        let needsBgFix = false;
        for (const colorFunc of unsupportedColorFunctions) {
            if (bg.includes(colorFunc)) {
                needsBgFix = true;
                break;
            }
        }

        if (needsBgFix) {
            htmlEl.style.backgroundColor = "#ffffff";
        }

        // Perbaiki border color jika menggunakan fungsi tidak didukung
        let needsBorderFix = false;
        for (const colorFunc of unsupportedColorFunctions) {
            if (borderColor.includes(colorFunc)) {
                needsBorderFix = true;
                break;
            }
        }

        if (needsBorderFix) {
            htmlEl.style.borderColor = "#cccccc";
        }

        // Khusus untuk syntax highlighting - pastikan kontras yang baik
        if (htmlEl.classList.contains('hljs') || htmlEl.closest('.hljs')) {
            htmlEl.style.color = "#000000";
            htmlEl.style.backgroundColor = "#f8f8f8";
        }
    });
}

/**
 * Parse teks dengan formatting markdown dan kembalikan array segmen
 */
function parseTextWithFormatting(text: string) {
    const segments: Array<{ text: string, bold?: boolean, italic?: boolean, code?: boolean }> = [];
    let currentIndex = 0;

    // Regex untuk mendeteksi formatting
    const formatRegex = /(\*\*(.*?)\*\*)|(\*(.*?)\*)|(`(.*?)`)/g;
    let match;

    while ((match = formatRegex.exec(text)) !== null) {
        // Tambahkan teks sebelum match jika ada
        if (match.index > currentIndex) {
            const beforeText = text.substring(currentIndex, match.index);
            if (beforeText) {
                segments.push({ text: beforeText });
            }
        }

        // Tambahkan teks dengan formatting
        if (match[1]) { // Bold **text**
            segments.push({ text: match[2], bold: true });
        } else if (match[3]) { // Italic *text*
            segments.push({ text: match[4], italic: true });
        } else if (match[5]) { // Code `text`
            segments.push({ text: match[6], code: true });
        }

        currentIndex = match.index + match[0].length;
    }

    // Tambahkan sisa teks
    if (currentIndex < text.length) {
        const remainingText = text.substring(currentIndex);
        if (remainingText) {
            segments.push({ text: remainingText });
        }
    }

    // Jika tidak ada formatting, kembalikan teks asli
    if (segments.length === 0) {
        segments.push({ text: text });
    }

    return segments;
}

/**
 * Parse markdown dan ekstrak teks untuk PDF
 */
function parseMarkdownToText(markdown: string) {
    const lines = markdown.split('\n');
    const elements: Array<{ type: string, content: string | Array<{ text: string, bold?: boolean, italic?: boolean, code?: boolean }>, level?: number }> = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        if (!line) {
            elements.push({ type: 'paragraph', content: '' });
            continue;
        }

        // Headers
        if (line.startsWith('#')) {
            const level = line.match(/^#+/)?.[0].length || 1;
            const content = line.replace(/^#+\s*/, '');
            elements.push({ type: 'header', content: parseTextWithFormatting(content), level });
        }
        // Code blocks
        else if (line.startsWith('```')) {
            const codeLines = [];
            i++; // Skip opening ```
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeLines.push(lines[i]);
                i++;
            }
            elements.push({ type: 'code', content: codeLines.join('\n') });
        }
        // Lists
        else if (line.match(/^[\*\-\+]\s/) || line.match(/^\d+\.\s/)) {
            const content = line.replace(/^[\*\-\+\d\.]\s*/, '');
            elements.push({ type: 'list', content: parseTextWithFormatting(content) });
        }
        // Regular paragraph
        else {
            // Parse dengan formatting
            const content = parseTextWithFormatting(line.replace(/\[(.*?)\]\(.*?\)/g, '$1')); // Remove links but keep text
            elements.push({ type: 'paragraph', content });
        }
    }

    return elements;
}

/**
 * Render teks dengan formatting ke PDF
 */
function renderFormattedText(pdf: jsPDF, segments: Array<{ text: string, bold?: boolean, italic?: boolean, code?: boolean }>, x: number, y: number, maxWidth: number, lineHeight: number = 6) {
    let currentX = x;
    let currentY = y;
    let lineStartY = y;
    const spaceWidth = pdf.getTextWidth(' ');

    for (const segment of segments) {
        // Set font berdasarkan formatting
        if (segment.code) {
            pdf.setFont("courier", "normal");
            pdf.setFontSize(9);
        } else if (segment.bold && segment.italic) {
            pdf.setFont("helvetica", "bolditalic");
        } else if (segment.bold) {
            pdf.setFont("helvetica", "bold");
        } else if (segment.italic) {
            pdf.setFont("helvetica", "italic");
        } else {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(11); // Reset font size
        }

        // Split teks jika terlalu panjang
        const words = segment.text.split(' ');

        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const wordWidth = pdf.getTextWidth(word);

            // Check if word fits on current line
            if (currentX + wordWidth > x + maxWidth && currentX > x) {
                currentY += lineHeight; // New line
                currentX = x;
                lineStartY = currentY;
            }

            // Render word
            pdf.text(word, currentX, currentY);
            currentX += wordWidth;

            // Add space after word (except last word)
            if (i < words.length - 1) {
                currentX += spaceWidth;
            }
        }
    }

    // Return the Y position after the last line
    return Math.max(currentY, lineStartY);
}

/**
 * Konversi Markdown → PDF sebagai teks murni (bukan gambar)
 * Menghasilkan PDF yang dapat dicopy-paste dan searchable
 */
export const export2PDF = async (markdown: string) => {
    const pdf = new jsPDF({
        unit: "mm",
        format: "a4",
        putOnlyUsedFonts: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 15;
    const maxWidth = pageWidth - (margin * 2);

    let currentY = margin;
    const lineHeight = 6;

    // Set default font
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);

    const elements = parseMarkdownToText(markdown);

    for (const element of elements) {
        // Check if we need a new page
        if (currentY > pageHeight - margin - 20) {
            pdf.addPage();
            currentY = margin;
        }

        switch (element.type) {
            case 'header':
                currentY += lineHeight;
                // Better header size scaling: H1=18, H2=16, H3=14, H4=13, H5=12, H6=11
                const headerSizes = [18, 16, 14, 13, 12, 11];
                const headerSize = headerSizes[(element.level || 1) - 1] || 11;
                const headerLineHeight = Math.max(headerSize * 0.6, 6);
                pdf.setFontSize(headerSize);

                if (Array.isArray(element.content)) {
                    // Render formatted header
                    pdf.setFont("helvetica", "bold");
                    const headerY = renderFormattedText(pdf, element.content, margin, currentY, maxWidth, headerLineHeight);
                    currentY = headerY + headerLineHeight;
                } else {
                    // Fallback untuk string biasa
                    pdf.setFont("helvetica", "bold");
                    const headerLines = pdf.splitTextToSize(element.content, maxWidth);
                    pdf.text(headerLines, margin, currentY);
                    currentY += headerLines.length * headerLineHeight;
                }

                currentY += 5; // Extra space after headers
                pdf.setFont("helvetica", "normal");
                pdf.setFontSize(11);
                break;

            case 'code':
                currentY += 3;
                pdf.setFont("courier", "normal");
                pdf.setFontSize(9);

                // Add background rectangle for code
                const codeContent = typeof element.content === 'string' ? element.content : '';
                const codeLines = codeContent.split('\n');
                const codeHeight = codeLines.length * 4 + 4;
                pdf.setFillColor(245, 245, 245);
                pdf.rect(margin - 2, currentY - 3, maxWidth + 4, codeHeight, 'F');

                for (const codeLine of codeLines) {
                    const wrappedCode = pdf.splitTextToSize(codeLine || ' ', maxWidth - 4);
                    pdf.text(wrappedCode, margin, currentY);
                    currentY += wrappedCode.length * 4;
                }

                currentY += 3;
                pdf.setFont("helvetica", "normal");
                pdf.setFontSize(11);
                break;

            case 'list':
                if (Array.isArray(element.content)) {
                    // Render formatted list
                    pdf.setFont("helvetica", "normal");
                    pdf.setFontSize(11);
                    pdf.text('•', margin, currentY);
                    const listY = renderFormattedText(pdf, element.content, margin + 5, currentY, maxWidth - 5, lineHeight);
                    currentY = listY + lineHeight;
                } else {
                    // Fallback untuk string biasa
                    const listLines = pdf.splitTextToSize(`• ${element.content}`, maxWidth - 5);
                    pdf.text(listLines, margin + 5, currentY);
                    currentY += listLines.length * lineHeight;
                }
                currentY += 2;
                break;

            case 'paragraph':
                if (element.content) {
                    if (Array.isArray(element.content)) {
                        // Render formatted paragraph
                        const paragraphY = renderFormattedText(pdf, element.content, margin, currentY, maxWidth, lineHeight);
                        currentY = paragraphY + lineHeight;
                    } else if (typeof element.content === 'string') {
                        // Fallback untuk string biasa
                        const paragraphLines = pdf.splitTextToSize(element.content, maxWidth);
                        pdf.text(paragraphLines, margin, currentY);
                        currentY += paragraphLines.length * lineHeight;
                    }
                }
                currentY += 4; // Space between paragraphs
                break;
        }
    }

    // Save the PDF
    pdf.save("document.pdf");
};

/**
 * Alternatif export menggunakan library puppeteer-like (untuk masa depan)
 * Saat ini menggunakan pendekatan text-based di atas
 */
export const export2PDFAlternative = export2PDF;
