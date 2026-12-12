/*
 * Daucord, a modification for Discord's desktop app
 * Copyright (c) 2026 Daucord contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// DaucordPhoenix-Setup.exe, an unofficial installer for Discord Phoenix alone. It downloads the
// build phoenix/pin.json pins from Discord's own servers, checks its size and SHA-256, and unpacks
// it with the small unpacker it carries (phoenix/unpacker, a brotli-tar reader made for this).
// A copy of it stays in %LOCALAPPDATA%\Programs\Daucord Phoenix Setup so Apps & features can
// uninstall Phoenix. It only installs stock Phoenix: no mod is loaded into it, and Discord only
// lets accounts in its Phoenix alpha past the start screen.
// C# 5 / .NET Framework 4.x. Build: phoenix/build.ps1 (needs the unpacker built first).

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Daucord Phoenix Setup (unofficial)")]
[assembly: AssemblyProduct("Daucord")]
[assembly: AssemblyCompany("Daucord")]
[assembly: AssemblyDescription("Unofficial Discord Phoenix installer from Daucord, not made by Discord")]
[assembly: AssemblyCopyright("GPL-3.0-or-later")]
[assembly: AssemblyVersion("DAUCORD_VERSION_NUMBER")]
[assembly: AssemblyFileVersion("DAUCORD_VERSION_NUMBER")]

namespace DaucordPhoenix.Installer
{
    // The Discord Phoenix build this release is tested with (phoenix/pin.json). build.ps1 swaps these.
    static class PhoenixPin
    {
        public const string Version = "PHOENIX_VERSION";
        public const string Url = "PHOENIX_URL";
        public const string Sha256 = "PHOENIX_SHA256";
        public const long Size = PHOENIX_SIZE;
    }

    static class Config
    {
        public const string Name = "Discord Phoenix";
        public const string Title = "Daucord Phoenix Setup";
        public const string Site = "https://github.com/realdausita/Daucord";
        public const string LogFile = "DaucordPhoenix-Setup.log";
        public const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\DaucordPhoenix";
    }

    static class Files
    {
        public static string LocalAppData
        {
            get { return Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData); }
        }

        public static string StartMenu
        {
            get { return Environment.GetFolderPath(Environment.SpecialFolder.Programs); }
        }

        public static string Desktop
        {
            get { return Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory); }
        }

        public static void TryDelete(string path)
        {
            try { File.Delete(path); }
            catch (Exception) { }
        }

        public static void TryDeleteDir(string path)
        {
            try { if (Directory.Exists(path)) Directory.Delete(path, true); }
            catch (Exception) { }
        }

        public static long Size(string dir)
        {
            try { return new DirectoryInfo(dir).GetFiles("*", SearchOption.AllDirectories).Sum(f => f.Length); }
            catch (Exception) { return 0; }
        }

        public static void AppendLog(string name, string line)
        {
            try
            {
                File.AppendAllText(Path.Combine(Path.GetTempPath(), name),
                    DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + line + Environment.NewLine);
            }
            catch (Exception) { }
        }

        public static void WriteResource(string name, string dest)
        {
            using (Stream source = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            {
                if (source == null) throw new Exception(name + " is missing from this installer");
                using (FileStream file = File.Create(dest))
                    source.CopyTo(file);
            }
        }
    }

    static class Phoenix
    {
        static readonly string[] Clients = { "Discord.exe", "DiscordDevelopment.exe", "DiscordCanary.exe", "DiscordPTB.exe" };

        public static string Dir
        {
            get { return Path.Combine(Path.Combine(Files.LocalAppData, "Programs"), Config.Name); }
        }

        // Marks a folder this installer made, the only kind it replaces or removes.
        public const string Marker = ".install-daucord-phoenix";

        public static double Megabytes
        {
            get { return PhoenixPin.Size / 1048576.0; }
        }

        public static bool InstalledHere
        {
            get { return File.Exists(Path.Combine(Dir, Marker)) && IsPhoenix(Dir); }
        }

        public static string InstalledBuild()
        {
            try { return File.ReadAllText(Path.Combine(Dir, Marker)).Trim(); }
            catch (Exception) { return null; }
        }

        // Phoenix keeps discord_media.exe or discord-packaging.json beside its executable, and
        // only Electron Discord has Update.exe beside its root stub.
        public static bool IsPhoenix(string app)
        {
            if (!Directory.Exists(app)) return false;
            bool marked = File.Exists(Path.Combine(app, "discord_media.exe"))
                || File.Exists(Path.Combine(app, "discord-packaging.json"));
            if (!marked || File.Exists(Path.Combine(app, "Update.exe"))) return false;
            return Executable(app) != null;
        }

        public static string PackagedClient(string app)
        {
            string json = Path.Combine(app, "discord-packaging.json");
            if (!File.Exists(json)) return null;
            Match m = Regex.Match(File.ReadAllText(json), "\"runtime_executable\"\\s*:\\s*\"([^\"]+)\"");
            if (!m.Success) return null;
            string name = m.Groups[1].Value;
            string exe = Path.Combine(app, name);
            return Path.GetFileName(name) == name && File.Exists(exe) ? exe : null;
        }

        public static string Executable(string app)
        {
            string packaged = PackagedClient(app);
            if (packaged != null) return packaged;
            foreach (string name in Clients)
            {
                string exe = Path.Combine(app, name);
                if (File.Exists(exe)) return exe;
            }
            return null;
        }

        public static List<string> Installs()
        {
            var found = new List<string>();
            Action<string> consider = delegate (string dir)
            {
                foreach (string app in new[] { Path.Combine(dir, "app"), dir })
                {
                    if (IsPhoenix(app) && !found.Contains(app, StringComparer.OrdinalIgnoreCase))
                    {
                        found.Add(app);
                        return;
                    }
                }
            };
            consider(Path.Combine(Files.LocalAppData, "DiscordPhoenix"));
            foreach (string root in new[] { Files.LocalAppData, Path.Combine(Files.LocalAppData, "Programs") })
            {
                string[] dirs;
                try { dirs = Directory.GetDirectories(root); }
                catch (Exception) { continue; }
                foreach (string dir in dirs) consider(dir);
            }
            return found;
        }

        // Whether a Discord Phoenix started from Dir is running, which holds its files open.
        public static bool Running()
        {
            string dir = Dir + Path.DirectorySeparatorChar;
            foreach (Process process in Process.GetProcesses())
            {
                try
                {
                    if (process.MainModule.FileName.StartsWith(dir, StringComparison.OrdinalIgnoreCase)) return true;
                }
                catch (Exception) { }
                finally { process.Dispose(); }
            }
            return false;
        }

        // Downloads the pinned Discord Phoenix package from Discord's servers, checks its size and
        // SHA-256, and unpacks it into Dir through the unpacker this installer carries. A folder
        // this installer didn't make is left alone.
        public static void Install(Action<string> log, Action<int> progress, string unpacker)
        {
            var url = new Uri(PhoenixPin.Url);
            if (url.Scheme != Uri.UriSchemeHttps || !url.Host.EndsWith(".dl2.discordapp.net", StringComparison.OrdinalIgnoreCase))
                throw new Exception("The Discord Phoenix download isn't on Discord's servers (" + url.Host + ")");
            if (Directory.Exists(Dir)
                && Directory.EnumerateFileSystemEntries(Dir).Any()
                && !File.Exists(Path.Combine(Dir, Marker)))
                throw new Exception(Dir + " has files this installer didn't put there, so it won't touch it");

            string package = Path.Combine(Path.GetTempPath(), "daucord-phoenix-" + Process.GetCurrentProcess().Id + ".distro");
            string staging = Dir + ".new";
            string old = Dir + ".old";
            try
            {
                Download(url, package, log, progress);
                log("Checking the download against its SHA-256...");
                Verify(package);
                Files.TryDeleteDir(staging);
                log("Unpacking Discord Phoenix...");
                Unpack(unpacker, package, staging);
                File.WriteAllText(Path.Combine(staging, Marker), PhoenixPin.Version + Environment.NewLine);
                Files.TryDeleteDir(old);
                if (Directory.Exists(Dir)) Directory.Move(Dir, old);
                Directory.Move(staging, Dir);
                Files.TryDeleteDir(old);
                log("Installed Discord Phoenix " + PhoenixPin.Version + " in " + Dir);
            }
            finally
            {
                Files.TryDelete(package);
                Files.TryDeleteDir(staging);
            }
        }

        static void Download(Uri url, string dest, Action<string> log, Action<int> progress)
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            var request = (HttpWebRequest)WebRequest.Create(url);
            request.UserAgent = "DaucordPhoenix-Setup";
            request.Timeout = 30000;
            request.ReadWriteTimeout = 60000;
            log(string.Format("Downloading Discord Phoenix {0} from Discord ({1:0} MB)...", PhoenixPin.Version, Megabytes));
            using (var response = (HttpWebResponse)request.GetResponse())
            using (Stream body = response.GetResponseStream())
            using (FileStream file = File.Create(dest))
            {
                var buffer = new byte[1 << 16];
                long done = 0;
                int shown = -1;
                int read;
                while ((read = body.Read(buffer, 0, buffer.Length)) > 0)
                {
                    done += read;
                    if (done > PhoenixPin.Size) throw new Exception("The Discord Phoenix download is bigger than the pinned package");
                    file.Write(buffer, 0, read);
                    int percent = (int)(done * 100 / PhoenixPin.Size);
                    if (percent == shown) continue;
                    shown = percent;
                    if (progress != null) progress(percent);
                    if (percent % 10 == 0) log(string.Format("  {0}% ({1:0} MB)", percent, done / 1048576.0));
                }
            }
        }

        static void Verify(string package)
        {
            if (new FileInfo(package).Length != PhoenixPin.Size)
                throw new Exception("The Discord Phoenix download was cut off, so it wasn't installed");
            using (SHA256 sha = SHA256.Create())
            using (FileStream file = File.OpenRead(package))
            {
                string hex = BitConverter.ToString(sha.ComputeHash(file)).Replace("-", "").ToLowerInvariant();
                if (hex != PhoenixPin.Sha256.ToLowerInvariant())
                    throw new Exception("The Discord Phoenix download doesn't match its SHA-256, so it wasn't installed");
            }
        }

        // The package is a brotli-compressed tar, which .NET Framework can't read, so the unpacker
        // this installer carries (phoenix/unpacker) unpacks it.
        static void Unpack(string unpacker, string package, string to)
        {
            var start = new ProcessStartInfo(unpacker, "--unpack-discord \"" + package + "\" \"" + to + "\"");
            start.UseShellExecute = false;
            start.CreateNoWindow = true;
            start.RedirectStandardError = true;
            using (Process process = Process.Start(start))
            {
                string error = process.StandardError.ReadToEnd();
                process.WaitForExit();
                if (process.ExitCode != 0) throw new Exception("Unpacking Discord Phoenix failed: " + error.Trim());
            }
        }
    }

    [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
    class ShellLink
    {
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
    interface IShellLinkW
    {
        void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int max, IntPtr data, int flags);
        void GetIDList(out IntPtr idList);
        void SetIDList(IntPtr idList);
        void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] string name, int max);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string name);
        void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder dir, int max);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string dir);
        void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder args, int max);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string args);
        void GetHotkey(out short hotkey);
        void SetHotkey(short hotkey);
        void GetShowCmd(out int show);
        void SetShowCmd(int show);
        void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int max, out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string path, int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, int reserved);
        void Resolve(IntPtr window, int flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)] string file);
    }

    static class Shortcut
    {
        // Shortcuts are made through the shell's COM objects, so this runs on an STA thread.
        public static void Make(string path, string target, string args, string workingDir, string description, string icon)
        {
            var link = (IShellLinkW)new ShellLink();
            try
            {
                link.SetPath(target);
                link.SetArguments(args);
                link.SetWorkingDirectory(workingDir);
                link.SetDescription(description);
                link.SetIconLocation(icon, 0);
                ((IPersistFile)link).Save(path, true);
            }
            finally
            {
                Marshal.ReleaseComObject(link);
            }
        }

        // Makes the shortcut in place of whatever was at `path` and reads it back. Windows' Start menu
        // can hold a shortcut open for a moment, so a busy file is tried again before this gives up.
        public static void MakeVerified(string path, string target, string args, string workingDir, string description, string icon)
        {
            Exception last = null;
            for (int attempt = 0; attempt < 5; attempt++)
            {
                if (attempt > 0) Thread.Sleep(400);
                try
                {
                    if (File.Exists(path)) File.Delete(path);
                    Make(path, target, args, workingDir, description, icon);
                    string made = Target(path);
                    if (made != null && string.Equals(made, target, StringComparison.OrdinalIgnoreCase)) return;
                    last = new Exception("it starts " + (string.IsNullOrEmpty(made) ? "nothing" : made));
                }
                catch (Exception ex)
                {
                    last = ex;
                }
            }
            throw new Exception("Couldn't write the shortcut " + path + " (" + last.Message + ")");
        }

        public static string Target(string path)
        {
            if (!File.Exists(path)) return null;
            var link = (IShellLinkW)new ShellLink();
            try
            {
                ((IPersistFile)link).Load(path, 0);
                var target = new StringBuilder(1024);
                link.GetPath(target, target.Capacity, IntPtr.Zero, 0);
                return target.ToString();
            }
            catch (Exception)
            {
                return null;
            }
            finally
            {
                Marshal.ReleaseComObject(link);
            }
        }

        // Whether the shortcut at `path` starts something inside `dir`, so a same-named shortcut
        // someone else made is never removed.
        public static bool PointsInto(string path, string dir)
        {
            if (!File.Exists(path)) return false;
            var link = (IShellLinkW)new ShellLink();
            try
            {
                ((IPersistFile)link).Load(path, 0);
                var target = new StringBuilder(1024);
                link.GetPath(target, target.Capacity, IntPtr.Zero, 0);
                return target.ToString().StartsWith(dir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
            }
            catch (Exception)
            {
                return false;
            }
            finally
            {
                Marshal.ReleaseComObject(link);
            }
        }
    }

    static class Core
    {
        // Where the copy of this installer that uninstalls Phoenix lives, outside Phoenix's own folder.
        public static string SetupDir
        {
            get { return Path.Combine(Path.Combine(Files.LocalAppData, "Programs"), "Daucord Phoenix Setup"); }
        }

        public static string SetupCopy
        {
            get { return Path.Combine(SetupDir, "DaucordPhoenix-Setup.exe"); }
        }

        static string StartLink
        {
            get { return Path.Combine(Files.StartMenu, Config.Name + ".lnk"); }
        }

        static string DesktopLink
        {
            get { return Path.Combine(Files.Desktop, Config.Name + ".lnk"); }
        }

        static string Self
        {
            get { return Path.GetFullPath(Application.ExecutablePath); }
        }

        // Discord Phoenix installs this installer didn't make, which it leaves alone.
        public static List<string> OtherInstalls()
        {
            return Phoenix.Installs()
                .Where(app => !(Phoenix.InstalledHere && string.Equals(app.TrimEnd(Path.DirectorySeparatorChar), Phoenix.Dir, StringComparison.OrdinalIgnoreCase)))
                .ToList();
        }

        public static string Status()
        {
            if (Phoenix.InstalledHere) return "Installed, build " + (Phoenix.InstalledBuild() ?? "unknown") + ", in " + Phoenix.Dir;
            List<string> others = OtherInstalls();
            if (others.Count > 0) return "Already installed at " + string.Join(", ", others);
            return "Not installed";
        }

        public static void Install(bool desktop, Action<string> log, Action<int> progress)
        {
            List<string> others = OtherInstalls();
            if (others.Count > 0) throw new Exception("Discord Phoenix is already installed at " + string.Join(", ", others));
            if (Phoenix.Running()) throw new Exception("Close Discord Phoenix first, then try again");

            string unpacker = Path.Combine(Path.GetTempPath(), "daucord-phoenix-unpack-" + Process.GetCurrentProcess().Id + ".exe");
            try
            {
                Files.WriteResource("unpacker.exe", unpacker);
                Phoenix.Install(log, progress, unpacker);
            }
            finally
            {
                Files.TryDelete(unpacker);
            }
            string exe = Phoenix.Executable(Phoenix.Dir);
            if (exe == null) throw new Exception("The Discord Phoenix package has no program to start");

            Directory.CreateDirectory(SetupDir);
            if (!string.Equals(Self, SetupCopy, StringComparison.OrdinalIgnoreCase)) File.Copy(Self, SetupCopy, true);
            Shortcut.MakeVerified(StartLink, exe, "", Phoenix.Dir, "Discord's new native app", exe);
            if (desktop) Shortcut.MakeVerified(DesktopLink, exe, "", Phoenix.Dir, "Discord's new native app", exe);
            else if (Shortcut.PointsInto(DesktopLink, Phoenix.Dir)) Files.TryDelete(DesktopLink);
            log(desktop ? "Added Start menu and desktop shortcuts" : "Added a Start menu shortcut");
            Register(exe);
            log("Added Discord Phoenix to Apps & features");
        }

        static void Register(string exe)
        {
            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(Config.UninstallKey))
            {
                key.SetValue("DisplayName", "Discord Phoenix (installed by Daucord Phoenix Setup)");
                key.SetValue("DisplayVersion", PhoenixPin.Version);
                key.SetValue("Publisher", "Daucord");
                key.SetValue("DisplayIcon", exe);
                key.SetValue("InstallLocation", Phoenix.Dir);
                key.SetValue("UninstallString", "\"" + SetupCopy + "\" --uninstall");
                key.SetValue("QuietUninstallString", "\"" + SetupCopy + "\" --uninstall --quiet");
                key.SetValue("URLInfoAbout", Config.Site);
                key.SetValue("HelpLink", Config.Site);
                key.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd"));
                key.SetValue("EstimatedSize", (int)(Files.Size(Phoenix.Dir) / 1024), RegistryValueKind.DWord);
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
        }

        public static void Start(Action<string> log)
        {
            string exe = Phoenix.Executable(Phoenix.Dir);
            if (exe == null) return;
            log("Starting Discord Phoenix...");
            var start = new ProcessStartInfo(exe);
            start.UseShellExecute = false;
            start.WorkingDirectory = Phoenix.Dir;
            Process.Start(start);
        }

        // Removes the Phoenix this installer made, its shortcuts and Apps & features entry, and says
        // whether there was one. Discord's login and settings live elsewhere
        // (%LOCALAPPDATA%\DiscordPhoenix) and stay.
        public static bool Uninstall(Action<string> log)
        {
            if (Phoenix.Running()) throw new Exception("Close Discord Phoenix first, then try again");
            foreach (string link in new[] { StartLink, DesktopLink })
            {
                if (Shortcut.PointsInto(link, Phoenix.Dir)) Files.TryDelete(link);
            }
            bool ours = File.Exists(Path.Combine(Phoenix.Dir, Phoenix.Marker));
            if (ours)
            {
                log("Removing " + Phoenix.Dir);
                Directory.Delete(Phoenix.Dir, true);
            }
            else if (Directory.Exists(Phoenix.Dir))
            {
                log(Phoenix.Dir + " wasn't installed by this installer, so it stays");
            }
            Files.TryDeleteDir(Phoenix.Dir + ".new");
            Files.TryDeleteDir(Phoenix.Dir + ".old");
            Registry.CurrentUser.DeleteSubKeyTree(Config.UninstallKey, false);
            if (Self.StartsWith(SetupDir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) DeleteLater(SetupDir);
            else Files.TryDeleteDir(SetupDir);
            log(ours ? "Discord Phoenix is uninstalled. Your Discord login and settings stay." : "There was no Discord Phoenix from this installer to remove.");
            return ours;
        }

        // A running program can't delete its own file or folder, so cmd removes it once this exits.
        public static void DeleteLater(string path)
        {
            string remove = Directory.Exists(path) ? "rmdir /s /q" : "del /f /q";
            var start = new ProcessStartInfo("cmd.exe", "/d /c ping -n 3 127.0.0.1 >nul & " + remove + " \"" + path + "\"");
            start.UseShellExecute = false;
            start.CreateNoWindow = true;
            try { Process.Start(start); }
            catch (Exception) { }
        }

        // Apps & features runs the copy in SetupDir, which can't remove its own folder, so that copy
        // starts another from %TEMP% that waits for it to exit and does the work.
        public static bool HandOver(string[] args)
        {
            if (!Self.StartsWith(SetupDir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) return false;
            int pid = Process.GetCurrentProcess().Id;
            string copy = Path.Combine(Path.GetTempPath(), "daucord-phoenix-uninstall-" + pid + ".exe");
            File.Copy(Self, copy, true);
            string passed = string.Join(" ", args.Where(arg => arg == "--uninstall" || arg == "--quiet").ToArray());
            var start = new ProcessStartInfo(copy, passed + " --wait-pid " + pid);
            start.UseShellExecute = false;
            Process.Start(start);
            return true;
        }
    }

    static class Theme
    {
        public static readonly Color Bg = Color.FromArgb(32, 32, 32);
        public static readonly Color Surface = Color.FromArgb(43, 43, 43);
        public static readonly Color Accent = Color.FromArgb(124, 108, 240);
        public static readonly Color Ink = Color.FromArgb(12, 12, 13);
        public static readonly Color Text1 = Color.FromArgb(255, 255, 255);
        public static readonly Color Muted = Color.FromArgb(173, 173, 173);

        public static Label Caption(string text, Point location)
        {
            return new Label { Text = text, ForeColor = Muted, AutoSize = true, Location = location, Font = new Font("Segoe UI Semibold", 8.5f) };
        }

        public static Button MakeButton(string text, Color bg, Point location, int width)
        {
            var b = new Button
            {
                Text = text,
                Location = location,
                Size = new Size(width, 40),
                FlatStyle = FlatStyle.Flat,
                BackColor = bg,
                ForeColor = Color.White,
                Cursor = Cursors.Hand,
                Font = new Font("Segoe UI Semibold", 10f)
            };
            b.FlatAppearance.BorderSize = 0;
            return b;
        }

        public static void PaintHeader(Graphics g, int width, string title, string accent, string subtitle)
        {
            g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

            using (var brush = new SolidBrush(Bg))
                g.FillRectangle(brush, 0, 0, width, 112);
            using (var line = new Pen(Color.FromArgb(62, 62, 62)))
                g.DrawLine(line, 28, 111, width - 28, 111);

            using (var f = new Font("Segoe UI Semibold", 20f, FontStyle.Bold))
                g.DrawString("D", f, new SolidBrush(Accent), 28, 30);

            using (var f = new Font("Segoe UI Semibold", 20f, FontStyle.Bold))
            {
                var titleBrush = new SolidBrush(Text1);
                var accentBrush = new SolidBrush(Color.FromArgb(206, 198, 255));
                g.DrawString(title, f, titleBrush, 64, 30);
                float tw = g.MeasureString(title, f).Width;
                g.DrawString(accent, f, accentBrush, 64 + tw + 8, 30);
            }

            using (var f = new Font("Segoe UI", 10f))
                g.DrawString(subtitle, f, new SolidBrush(Muted), 28, 72);
        }
    }

    class MainForm : Form
    {
        readonly Label statusLabel;
        readonly CheckBox desktopBox;
        readonly CheckBox startBox;
        readonly Button installButton;
        readonly Button uninstallButton;
        readonly TextBox logBox;
        readonly ProgressBar bar;

        public MainForm()
        {
            Text = Config.Title + " (unofficial)";
            AutoScaleMode = AutoScaleMode.Dpi;
            AutoScaleDimensions = new SizeF(96F, 96F);
            ClientSize = new Size(640, 572);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            BackColor = Theme.Bg;
            ForeColor = Theme.Text1;
            Font = new Font("Segoe UI", 10f);
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);

            var header = new Panel { Location = new Point(0, 0), Size = new Size(640, 112) };
            header.Paint += delegate (object sender, PaintEventArgs e)
            {
                Theme.PaintHeader(e.Graphics, 640, "Discord Phoenix", "Setup", "Unofficial installer from Daucord, not made by Discord");
            };

            var statusTitle = Theme.Caption("DISCORD PHOENIX", new Point(28, 128));
            statusLabel = new Label { AutoSize = true, Location = new Point(28, 148), ForeColor = Theme.Text1, MaximumSize = new Size(584, 0) };

            string about = string.Format(
                "Installs Discord Phoenix {0}, Discord's new native app, straight from Discord's own servers ({1:0} MB) " +
                "after checking it against its SHA-256. Discord only lets accounts in its Phoenix alpha past the start " +
                "screen. This installer only installs Phoenix itself; it doesn't change who can sign in.",
                PhoenixPin.Version, Phoenix.Megabytes);
            var aboutLabel = new Label
            {
                Text = about,
                AutoSize = true,
                MaximumSize = new Size(584, 0),
                Location = new Point(28, 180),
                ForeColor = Theme.Muted
            };

            desktopBox = new CheckBox { Text = "Desktop shortcut", Checked = true, AutoSize = true, Location = new Point(28, 252), ForeColor = Theme.Text1 };
            startBox = new CheckBox { Text = "Start Discord Phoenix when done", Checked = true, AutoSize = true, Location = new Point(200, 252), ForeColor = Theme.Text1 };

            installButton = Theme.MakeButton("Install", Theme.Accent, new Point(28, 288), 190);
            installButton.ForeColor = Theme.Ink;
            uninstallButton = Theme.MakeButton("Uninstall", Theme.Surface, new Point(228, 288), 150);

            bar = new ProgressBar { Style = ProgressBarStyle.Marquee, Location = new Point(28, 340), Size = new Size(584, 4), Visible = false };
            logBox = new TextBox
            {
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Vertical,
                Location = new Point(28, 352),
                Size = new Size(584, 170),
                BackColor = Theme.Surface,
                ForeColor = Theme.Text1,
                BorderStyle = BorderStyle.None,
                Font = new Font("Consolas", 9.5f)
            };
            var footer = new LinkLabel
            {
                Text = "Free and open source (GPL-3.0). github.com/realdausita/Daucord",
                AutoSize = true,
                Location = new Point(28, 538),
                ForeColor = Theme.Muted,
                LinkColor = Theme.Accent,
                ActiveLinkColor = Theme.Text1
            };
            footer.LinkArea = new LinkArea(footer.Text.IndexOf("github.com", StringComparison.Ordinal), "github.com/realdausita/Daucord".Length);
            footer.LinkClicked += delegate { Process.Start(Config.Site); };

            Controls.AddRange(new Control[]
            {
                header, statusTitle, statusLabel, aboutLabel, desktopBox, startBox,
                installButton, uninstallButton, bar, logBox, footer
            });

            installButton.Click += delegate { Run(true); };
            uninstallButton.Click += delegate
            {
                string question = "Uninstall Discord Phoenix? Your Discord login and settings stay.";
                if (MessageBox.Show(this, question, Config.Title, MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes) Run(false);
            };

            RefreshStatus();
            Log("This unofficial installer gets Discord Phoenix " + PhoenixPin.Version + " from Discord's own servers.");
        }

        void RefreshStatus()
        {
            bool ours = Phoenix.InstalledHere;
            bool others = Core.OtherInstalls().Count > 0;
            statusLabel.Text = Core.Status();
            statusLabel.ForeColor = ours || others ? Theme.Text1 : Theme.Accent;
            installButton.Text = ours ? "Reinstall" : "Install";
            installButton.Enabled = !others;
            uninstallButton.Enabled = ours;
        }

        void Log(string line)
        {
            if (InvokeRequired)
            {
                BeginInvoke(new Action<string>(Log), line);
                return;
            }
            logBox.AppendText(line + Environment.NewLine);
            Files.AppendLog(Config.LogFile, line);
        }

        void ShowProgress(int percent)
        {
            if (InvokeRequired)
            {
                BeginInvoke(new Action<int>(ShowProgress), percent);
                return;
            }
            bar.Style = ProgressBarStyle.Continuous;
            bar.Value = Math.Max(0, Math.Min(100, percent));
        }

        void SetBusy(bool busy)
        {
            installButton.Enabled = !busy;
            uninstallButton.Enabled = !busy;
            desktopBox.Enabled = !busy;
            startBox.Enabled = !busy;
            bar.Style = ProgressBarStyle.Marquee;
            bar.Visible = busy;
        }

        void Run(bool install)
        {
            bool desktop = desktopBox.Checked;
            bool start = startBox.Checked;
            SetBusy(true);

            var worker = new Thread(delegate ()
            {
                try
                {
                    if (install)
                    {
                        Core.Install(desktop, Log, ShowProgress);
                        Log("Done. Discord Phoenix " + PhoenixPin.Version + " is installed.");
                        if (start) Core.Start(Log);
                        else Log("Start it from the \"Discord Phoenix\" shortcut.");
                    }
                    else
                    {
                        Core.Uninstall(Log);
                    }
                }
                catch (Exception ex)
                {
                    Log("Error: " + ex.Message);
                }
                finally
                {
                    BeginInvoke(new Action(delegate
                    {
                        SetBusy(false);
                        RefreshStatus();
                    }));
                }
            });
            // The shortcuts are made through the shell's COM objects, which want an STA thread.
            worker.SetApartmentState(ApartmentState.STA);
            worker.IsBackground = true;
            worker.Start();
        }
    }

    static class Program
    {
        [DllImport("kernel32.dll")]
        static extern bool AttachConsole(int processId);

        [DllImport("user32.dll")]
        static extern bool SetProcessDPIAware();

        [STAThread]
        static int Main(string[] args)
        {
            RemoveUninstallerCopies();
            if (args.Contains("--selftest")) return RunSelfTest();
            if (args.Contains("--uninstall")) return RunUninstall(args);
            if (args.Contains("--install") || args.Contains("--status")) return RunCli(args);

            SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
            return 0;
        }

        static int RunSelfTest()
        {
            bool ok = true;
            string unpacker = "missing";
            try
            {
                using (Stream source = Assembly.GetExecutingAssembly().GetManifestResourceStream("unpacker.exe"))
                {
                    if (source == null) ok = false;
                    else unpacker = source.Length + " bytes";
                }
                var url = new Uri(PhoenixPin.Url);
                if (url.Scheme != Uri.UriSchemeHttps || !url.Host.EndsWith(".dl2.discordapp.net", StringComparison.OrdinalIgnoreCase)) ok = false;
                if (PhoenixPin.Sha256.Length != 64) ok = false;
            }
            catch (Exception) { ok = false; }
            try
            {
                File.WriteAllText(Path.Combine(Path.GetTempPath(), "daucord-phoenix-selftest.txt"),
                    (ok ? "OK" : "FAIL") + Environment.NewLine +
                    "unpacker=" + unpacker + Environment.NewLine +
                    "pin=" + PhoenixPin.Version + " " + PhoenixPin.Size + " bytes" + Environment.NewLine +
                    "url=" + PhoenixPin.Url + Environment.NewLine);
            }
            catch (Exception) { }
            return ok ? 0 : 1;
        }

        // --install [--no-desktop] [--start] | --status
        static int RunCli(string[] args)
        {
            AttachConsole(-1);
            Action<string> log = delegate (string line)
            {
                Console.WriteLine(line);
                Files.AppendLog(Config.LogFile, line);
            };
            Console.WriteLine();
            try
            {
                if (args.Contains("--status"))
                {
                    log("Discord Phoenix: " + Core.Status());
                }
                else if (Core.OtherInstalls().Count > 0)
                {
                    log("Discord Phoenix: " + Core.Status() + ". Nothing to do.");
                }
                else
                {
                    Core.Install(!args.Contains("--no-desktop"), log, null);
                    log("Discord Phoenix " + PhoenixPin.Version + " installed.");
                    if (args.Contains("--start")) Core.Start(log);
                }
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("Error: " + ex.Message);
                return 1;
            }
        }

        // --uninstall [--quiet], from Apps & features or a terminal. Without a terminal and --quiet it
        // asks first and reports in a message box.
        static int RunUninstall(string[] args)
        {
            bool console = AttachConsole(-1);
            bool quiet = args.Contains("--quiet");
            int waitPid = 0;
            int at = Array.IndexOf(args, "--wait-pid");
            if (at >= 0 && at + 1 < args.Length) int.TryParse(args[at + 1], out waitPid);
            if (waitPid == 0 && Core.HandOver(args)) return 0;
            if (waitPid > 0)
            {
                try { Process.GetProcessById(waitPid).WaitForExit(30000); }
                catch (Exception) { }
            }

            bool dialogs = !console && !quiet;
            if (dialogs) Application.EnableVisualStyles();
            Action<string> log = delegate (string line)
            {
                if (console) Console.WriteLine(line);
                Files.AppendLog(Config.LogFile, line);
            };
            if (console) Console.WriteLine();
            try
            {
                if (dialogs)
                {
                    string question = "Uninstall Discord Phoenix? Your Discord login and settings stay.";
                    if (MessageBox.Show(question, Config.Title, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return 1;
                }
                bool removed = Core.Uninstall(log);
                if (dialogs)
                {
                    MessageBox.Show(
                        removed ? "Discord Phoenix is uninstalled." : "There was no Discord Phoenix from this installer to remove.",
                        Config.Title, MessageBoxButtons.OK, MessageBoxIcon.Information);
                }
                return 0;
            }
            catch (Exception ex)
            {
                if (dialogs) MessageBox.Show(ex.Message, Config.Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
                else Console.Error.WriteLine("Error: " + ex.Message);
                return 1;
            }
            finally
            {
                // The copy HandOver started deletes itself once it exits.
                if (waitPid > 0) Core.DeleteLater(Path.GetFullPath(Application.ExecutablePath));
            }
        }

        // Copies a finished uninstall left in %TEMP% when cmd couldn't remove them.
        static void RemoveUninstallerCopies()
        {
            string self = Path.GetFullPath(Application.ExecutablePath);
            try
            {
                foreach (string copy in Directory.GetFiles(Path.GetTempPath(), "daucord-phoenix-uninstall-*.exe"))
                {
                    if (!string.Equals(Path.GetFullPath(copy), self, StringComparison.OrdinalIgnoreCase)) Files.TryDelete(copy);
                }
            }
            catch (Exception) { }
        }
    }
}
