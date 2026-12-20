// Redraws the bottom line of social-preview.png with the current plugin count.
// Compile: csc.exe /nologo /optimize+ /target:exe /out:fix-social.exe /r:System.Drawing.dll branding\fix-social.cs
// Run from the repo root. The LINE constant below is the text to draw.
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

class FixSocial
{
    static Bitmap bmp;
    static BitmapData data;
    static byte[] px;
    static int W, H, stride;

    static void Lock()
    {
        Rectangle rect = new Rectangle(0, 0, W, H);
        data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        stride = data.Stride;
        px = new byte[stride * H];
        Marshal.Copy(data.Scan0, px, 0, px.Length);
    }
    static void Unlock()
    {
        Marshal.Copy(px, 0, data.Scan0, px.Length);
        bmp.UnlockBits(data);
    }
    static int Idx(int x, int y) { return y * stride + x * 4; }
    static void GetPx(int x, int y, out int r, out int g, out int b)
    {
        int i = Idx(x, y);
        b = px[i]; g = px[i + 1]; r = px[i + 2];
    }
    static void RowBg(int y, out int r, out int g, out int b)
    {
        int cy = Math.Max(0, Math.Min(H - 1, y));
        GetPx(6, cy, out r, out g, out b);
    }
    static bool IsInk(int x, int y)
    {
        int br, bgc, bb, r, g, b;
        RowBg(y, out br, out bgc, out bb);
        GetPx(x, y, out r, out g, out b);
        return Math.Abs(r - br) + Math.Abs(g - bgc) + Math.Abs(b - bb) > 60;
    }
    static void EraseRect(int x0, int y0, int x1, int y1)
    {
        for (int y = Math.Max(0, y0); y <= Math.Min(H - 1, y1); y++)
        {
            int br, bgc, bb;
            RowBg(y, out br, out bgc, out bb);
            for (int x = Math.Max(0, x0); x <= Math.Min(W - 1, x1); x++)
            {
                int i = Idx(x, y);
                px[i] = (byte)bb; px[i + 1] = (byte)bgc; px[i + 2] = (byte)br; px[i + 3] = 255;
            }
        }
    }

    const string LINE = "733 plugins  |  Windows installer  |  Verified updates  |  GPL-3.0";

    static void Main()
    {
        bmp = new Bitmap("branding/social-preview.png");
        W = bmp.Width; H = bmp.Height;
        Lock();

        int minY = H, maxY = 0, lineMinX = -1, lineMaxX = 0;
        for (int y = 555; y <= 620; y++)
        {
            for (int x = 40; x < W; x++)
            {
                if (IsInk(x, y))
                {
                    if (lineMinX < 0 || x < lineMinX) lineMinX = x;
                    if (x > lineMaxX) lineMaxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                    break;
                }
            }
            for (int x = W - 1; x >= 40; x--)
            {
                if (IsInk(x, y)) { if (x > lineMaxX) lineMaxX = x; break; }
            }
        }
        int targetW = lineMaxX - lineMinX + 1;
        int targetH = maxY - minY + 1;
        Console.WriteLine(string.Format("line x {0}..{1} y {2}..{3} w={4} h={5}", lineMinX, lineMaxX, minY, maxY, targetW, targetH));

        EraseRect(lineMinX - 4, minY - 4, lineMaxX + 4, maxY + 4);
        Unlock();

        Color textColor = Color.FromArgb(255, 123, 156, 255);
        string[] families = new string[] { "Segoe UI", "Arial Narrow", "Arial" };
        string bestFam = null; float bestSize = 32; double bestScore = double.MaxValue; float bestW = 0;

        using (Bitmap tmp = new Bitmap(1400, 140))
        using (Graphics tg = Graphics.FromImage(tmp))
        {
            tg.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAlias;
            StringFormat fmt = (StringFormat)StringFormat.GenericTypographic.Clone();
            fmt.FormatFlags |= StringFormatFlags.MeasureTrailingSpaces;
            foreach (string fam in families)
            {
                Font test = null;
                try { test = new Font(fam, 40); } catch { continue; }
                bool ok = test.FontFamily.Name == fam;
                test.Dispose();
                if (!ok) continue;
                for (float s = 26; s <= 52; s += 0.5f)
                {
                    Font f = new Font(fam, s, FontStyle.Regular);
                    SizeF m = tg.MeasureString(LINE, f, PointF.Empty, fmt);
                    double capEst = s * (96.0 / 72.0) * 0.72;
                    double score = Math.Abs(m.Width - targetW) + Math.Abs(capEst - targetH) * 2.0;
                    if (score < bestScore) { bestScore = score; bestFam = fam; bestSize = s; bestW = m.Width; }
                    f.Dispose();
                }
            }
            fmt.Dispose();
        }
        Console.WriteLine(string.Format("chosen: {0} {1}pt width={2:F1} score={3:F1}", bestFam, bestSize, bestW, bestScore));

        Font font = new Font(bestFam, bestSize, FontStyle.Regular);
        SolidBrush brush = new SolidBrush(textColor);

        float offX = 0, offY = 0;
        using (Bitmap tmp = new Bitmap(1400, 160))
        using (Graphics tg = Graphics.FromImage(tmp))
        {
            tg.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAlias;
            StringFormat fmt = (StringFormat)StringFormat.GenericTypographic.Clone();
            fmt.FormatFlags |= StringFormatFlags.MeasureTrailingSpaces;
            tg.DrawString(LINE, font, brush, 20f, 40f, fmt);
            fmt.Dispose();
            tg.Dispose();
            BitmapData td = tmp.LockBits(new Rectangle(0, 0, tmp.Width, tmp.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            byte[] tp = new byte[td.Stride * tmp.Height];
            Marshal.Copy(td.Scan0, tp, 0, tp.Length);
            int mnX = tmp.Width, mnY = tmp.Height;
            for (int y = 0; y < tmp.Height; y++)
            {
                for (int x = 0; x < tmp.Width; x++)
                {
                    int i = y * td.Stride + x * 4;
                    int r = tp[i + 2], g = tp[i + 1], b = tp[i];
                    if (Math.Abs(r - 123) + Math.Abs(g - 156) + Math.Abs(b - 255) < 220 && b > 180)
                    {
                        if (x < mnX) mnX = x;
                        if (y < mnY) mnY = y;
                    }
                }
            }
            tmp.UnlockBits(td);
            offX = mnX - 20; offY = mnY - 40;
        }
        Console.WriteLine(string.Format("ink offset: {0},{1}", offX, offY));

        float dx = lineMinX - offX;
        float dy = minY - offY;
        using (Graphics g = Graphics.FromImage(bmp))
        {
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAlias;
            StringFormat fmt2 = (StringFormat)StringFormat.GenericTypographic.Clone();
            fmt2.FormatFlags |= StringFormatFlags.MeasureTrailingSpaces;
            g.DrawString(LINE, font, brush, dx, dy, fmt2);
            fmt2.Dispose();
        }

        string outp = Path.Combine(Path.GetTempPath(), "social-preview-new.png");
        bmp.Save(outp, ImageFormat.Png);
        Console.WriteLine("saved: " + outp);
        font.Dispose(); brush.Dispose(); bmp.Dispose();
    }
}
