using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using System.Collections.Generic;

namespace Robur {
    internal static class Program {
        private const string Site = "https://roburjiujitsu.onrender.com/";
        [STAThread]
        private static void Main() {
            try {
                // Use a regular installed browser in app-window mode rather than
                // an embedded webview, so Google sign-in uses browser security.
                string[] roots = {
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
                };
                foreach (string browser in new[] {"Microsoft\\Edge\\Application\\msedge.exe", "Google\\Chrome\\Application\\chrome.exe"}) {
                    foreach (string root in roots) {
                        if (String.IsNullOrEmpty(root)) continue;
                        string path = Path.Combine(root, browser);
                        if (!File.Exists(path)) continue;
                        try {
                            Process.Start(new ProcessStartInfo(path, "--app=" + Site) { UseShellExecute = false });
                            return;
                        } catch { /* fall back to another installed browser */ }
                    }
                }
                Process.Start(new ProcessStartInfo(Site) { UseShellExecute = true });
            } catch {
                MessageBox.Show("Nao foi possivel abrir a Robur. Abra " + Site + " no Microsoft Edge ou Google Chrome.", "Robur Jiu-Jitsu", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }
    }
}
