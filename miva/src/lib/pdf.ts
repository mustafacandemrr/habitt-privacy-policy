import * as Print from 'expo-print';
import { Platform } from 'react-native';
import { colors } from '../theme/tokens';
import { shareFile } from './files';

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type PdfRow = { label: string; value: string; change: string };

/** A one-page report in the app's colours (Figtree is not embedded; the system sans-serif is used). */
export function reportHtml(o: { title: string; heading: string; rows: PdfRow[]; footnote: string; lang: string }) {
  const rows = o.rows
    .map((r) => `<tr><td>${esc(r.label)}</td><td class="v">${esc(r.value)}</td><td class="c">${esc(r.change)}</td></tr>`)
    .join('');
  return `<!DOCTYPE html><html lang="${esc(o.lang)}"><head><meta charset="utf-8"><title>${esc(o.title)}</title>
<style>
body{font-family:-apple-system,Roboto,'Segoe UI',Helvetica,Arial,sans-serif;color:${colors.text};margin:40px;}
.logo{font-family:'Brush Script MT',cursive;font-size:40px;color:${colors.brand};margin:0}
h1{font-size:22px;margin:8px 0 4px}h2{font-size:16px;font-weight:600;color:${colors.muted};margin:0 0 24px}
table{width:100%;border-collapse:collapse;font-size:15px}td{padding:14px 12px;border-bottom:1px solid ${colors.divider}}
.v{font-weight:700;text-align:right}.c{text-align:right;color:${colors.muted};width:30%}
p{font-size:12px;color:${colors.muted};margin-top:24px}
</style></head><body><p class="logo">Miva</p><h1>${esc(o.title)}</h1><h2>${esc(o.heading)}</h2><table>${rows}</table><p>${esc(o.footnote)}</p></body></html>`;
}

/** Phone: renders the PDF and opens the share sheet (save to Files, Drive, email…). Web: the browser's print dialog ("Save as PDF"). */
export async function exportPdf(html: string, fileTitle: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    const frame = document.createElement('iframe');
    frame.style.position = 'fixed';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.style.border = '0';
    document.body.appendChild(frame);
    const doc = frame.contentWindow!.document;
    doc.open();
    doc.write(html);
    doc.close();
    frame.contentWindow!.focus();
    frame.contentWindow!.print();
    setTimeout(() => frame.remove(), 60_000);
    return true;
  }
  const { uri } = await Print.printToFileAsync({ html });
  return shareFile(uri, 'application/pdf', fileTitle);
}
