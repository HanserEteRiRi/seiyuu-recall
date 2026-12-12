using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("不背声优")]
[assembly: AssemblyProduct("不背声优")]
[assembly: AssemblyVersion("1.1.0.0")]
[assembly: AssemblyFileVersion("1.1.0.0")]

static class Program
{
    internal static string Shot, Data;
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string className, string title);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr handle);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr handle);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr handle, int command);
    internal static Stream Resource(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }

    [STAThread]
    static void Main(string[] args)
    {
        if (args.Length == 2 && args[0] == "--smoke") Shot = Path.GetFullPath(args[1]);
        System.Threading.Mutex instance = null;
        try
        {
            if (Shot == null) {
                bool first;
                instance = new System.Threading.Mutex(false, @"Local\BubeiShengyou.Desktop", out first);
                if (!first) {
                    var existing = FindWindow(null, "不背声优");
                    if (existing != IntPtr.Zero) {
                        if (IsIconic(existing)) ShowWindow(existing, 9);
                        SetForegroundWindow(existing);
                    }
                    return;
                }
            }
            if (Shot != null) Directory.CreateDirectory(Path.GetDirectoryName(Shot));
            Data = Shot == null ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BubeiShengyou")
                : Path.Combine(Path.GetDirectoryName(Shot), "smoke-data");
            AppDomain.CurrentDomain.AssemblyResolve += (sender, e) => {
                var name = new AssemblyName(e.Name).Name;
                if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
                using (var input = Resource(name + ".dll"))
                using (var ms = new MemoryStream()) { input.CopyTo(ms); return Assembly.Load(ms.ToArray()); }
            };
            var folder = Path.Combine(Data, Sdk.LoaderHash.Substring(0, 16));
            Directory.CreateDirectory(folder);
            var loader = Path.Combine(folder, "WebView2Loader.dll");
            if (!File.Exists(loader))
            {
                var temp = loader + Guid.NewGuid().ToString("N");
                using (var input = Resource("WebView2Loader.dll"))
                using (var output = File.Create(temp)) input.CopyTo(output);
                try { File.Move(temp, loader); }
                catch (IOException) { if (!File.Exists(loader)) throw; File.Delete(temp); }
            }
            using (var file = File.OpenRead(loader))
            using (var sha = SHA256.Create())
                if (BitConverter.ToString(sha.ComputeHash(file)).Replace("-", "").ToLowerInvariant() != Sdk.LoaderHash)
                    throw new InvalidDataException("WebView2 加载组件已损坏，请删除此文件后重启程序。\n" + loader);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.ThreadException += (s, e) => { Error(e.Exception); Application.Exit(); };
            Application.Run(new MainWindow(folder));
        }
        catch (Exception e) { Error(e); }
        finally { if (instance != null) instance.Dispose(); }
    }

    internal static void Error(Exception error)
    {
        Environment.ExitCode = 1;
        if (Shot != null) File.WriteAllText(Shot + ".error.txt", error.ToString());
        else MessageBox.Show("启动失败。请确认已安装 Microsoft Edge WebView2 运行时（x64）。\n\n" + error.GetBaseException().Message,
            "不背声优", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

sealed class MainWindow : Form
{
    const string Origin = "https://bubei-shengyou.example";
    readonly WebView2 view = new WebView2();
    readonly ZipArchive site = new ZipArchive(Program.Resource("site.zip"), ZipArchiveMode.Read);
    readonly Timer timeout = new Timer { Interval = 30000 };
    readonly bool smoke = Program.Shot != null;
    protected override bool ShowWithoutActivation { get { return smoke; } }

    public MainWindow(string loader)
    {
        Text = "不背声优";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.Manual;
        AutoScaleMode = AutoScaleMode.None;
        BackColor = Color.White;
        if (smoke) { Opacity = 0; ShowInTaskbar = false; }
        using (var g = CreateGraphics())
        {
            double scale = g.DpiX / 96.0;
            var work = Screen.FromPoint(Cursor.Position).WorkingArea;
            var frame = SizeFromClientSize(Size.Empty);
            Func<int, int, Size> fit = (w, h) => new Size(Math.Min((int)Math.Round(scale*w), work.Width-frame.Width),
                Math.Min((int)Math.Round(scale*h), work.Height-frame.Height));
            ClientSize = fit(1190, 810);
            MinimumSize = SizeFromClientSize(fit(840, 610));
            Location = new Point(work.Left + (work.Width - Width) / 2, work.Top + (work.Height - Height) / 2);
        }
        view.Dock = DockStyle.Fill;
        Controls.Add(view);
        Shown += async (s, e) => {
            try
            {
                if (smoke) {
                    timeout.Tick += (o, a) => Fail(new TimeoutException("加载首页超时"));
                    timeout.Start();
                }
                CoreWebView2Environment.SetLoaderDllFolderPath(loader);
                var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "Profile"));
                if (IsDisposed) return;
                await view.EnsureCoreWebView2Async(env);
                if (IsDisposed) return;
                var core = view.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += Serve;
                core.NavigationStarting += (o, a) => {
                    if (!a.Uri.StartsWith(Origin + "/", StringComparison.Ordinal)) {
                        a.Cancel = true;
                        if (a.IsUserInitiated) External(a.Uri);
                    }
                };
                core.NewWindowRequested += (o, a) => {
                    a.Handled = true;
                    if (a.IsUserInitiated) External(a.Uri);
                };
                core.DownloadStarting += (o, a) => {
                    if (!a.DownloadOperation.Uri.StartsWith("blob:" + Origin + "/", StringComparison.Ordinal) || smoke)
                        a.Cancel = true;
                };
                if (smoke) core.NavigationCompleted += Smoke;
                core.Navigate(Origin + "/index.html");
            }
            catch (Exception ex) { Fail(ex); }
        };
        FormClosed += (s, e) => { timeout.Dispose(); view.Dispose(); site.Dispose(); };
    }

    void Fail(Exception e) { if (!IsDisposed) { Program.Error(e); Close(); } }

    void External(string url)
    {
        Uri uri;
        if (!smoke && Uri.TryCreate(url, UriKind.Absolute, out uri) && uri.Scheme == "https" &&
            uri.Host.Length > 0 && uri.Host != "bubei-shengyou.example")
        {
            try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
            catch (Exception e) { MessageBox.Show(this, "无法打开浏览器。\n" + e.Message, Text); }
        }
    }

    // WebView2 serializes requests on the UI thread. Inflate only requested entries.
    void Serve(object sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        string url = e.Request.Uri;
        if (url.StartsWith("blob:") || url.StartsWith("data:")) return;
        var env = view.CoreWebView2.Environment;
        var entry = url.StartsWith(Origin + "/", StringComparison.Ordinal)
            ? site.GetEntry(Uri.UnescapeDataString(new Uri(url).AbsolutePath.Substring(1))) : null;
        if (entry == null) {
            e.Response = env.CreateWebResourceResponse(null, 404, "Not Found", "");
            return;
        }
        var data = new MemoryStream((int)entry.Length);
        using (var stream = entry.Open()) stream.CopyTo(data);
        data.Position = 0;
        e.Response = env.CreateWebResourceResponse(data, 200, "OK",
            "Content-Type: " + Mime(entry.Name) + "\r\nCache-Control: no-store\r\n");
    }

    static string Mime(string name)
    {
        switch (Path.GetExtension(name).ToLowerInvariant()) {
            case ".html": return "text/html; charset=utf-8";
            case ".js": case ".mjs": return "text/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".json": return "application/json; charset=utf-8";
            case ".jpg": case ".jpeg": return "image/jpeg";
            case ".svg": return "image/svg+xml";
            case ".png": return "image/png";
            case ".gif": return "image/gif";
            case ".ico": return "image/x-icon";
            case ".webp": return "image/webp";
            case ".avif": return "image/avif";
            case ".woff2": return "font/woff2";
            case ".woff": return "font/woff";
            case ".ttf": return "font/ttf";
            case ".otf": return "font/otf";
            case ".wasm": return "application/wasm";
            default: return "application/octet-stream";
        }
    }

    async void Smoke(object sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        try {
            if (!e.IsSuccess) throw new Exception(e.WebErrorStatus.ToString());
            var core = view.CoreWebView2;
            string result = "null";
            for (int i = 0; i < 50 && result == "null"; ++i) {
                await Task.Delay(200);
                result = await core.ExecuteScriptAsync(@"document.querySelector('.home .portrait') && Array.from(document.images).every(i=>i.complete) ? ({
                    title:document.title, text:document.body.innerText.slice(0,2000),
                    width:innerWidth,height:innerHeight,scrollWidth:document.body.scrollWidth,
                    images:document.images.length,broken:Array.from(document.images).filter(x=>x.complete&&!x.naturalWidth).map(x=>x.src)
                }) : null");
            }
            if (result == "null") throw new Exception("首页没有可见内容");
            await Task.Delay(350);
            using (var output = File.Create(Program.Shot))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, output);
            File.WriteAllText(Path.ChangeExtension(Program.Shot, "json"), result, new UTF8Encoding(false));
            Close();
        }
        catch (Exception ex) { Fail(ex); }
    }
}
