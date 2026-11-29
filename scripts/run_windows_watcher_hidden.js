// WSH JScript (not Node.js). Keep the source ASCII and ES3-compatible.
// WshShell.Run expands %VARIABLES% even inside quotes. Reject such paths
// rather than executing a different file. Only local, drive-absolute paths.
function safePath(value) {
    return /^[a-zA-Z]:\\/.test(value) && !/[<>:"|?*%\x00-\x1f]/.test(value.substring(2));
}

function runWatcher() {
    var args = WScript.Arguments;
    if (args.length !== 1 && args.length !== 2) return 2;
    var probe = args.length === 2 && String(args.Item(1)) === "--probe";
    if (args.length === 2 && !probe) return 2;

    var nodeExe = String(args.Item(0));
    var fso = new ActiveXObject("Scripting.FileSystemObject");
    var scriptDir = fso.GetParentFolderName(WScript.ScriptFullName);
    var watcherPath = fso.BuildPath(fso.GetParentFolderName(scriptDir), "auto_localize_watcher.js");
    if (!safePath(nodeExe) || !safePath(watcherPath) ||
        String(fso.GetFileName(nodeExe)).toLowerCase() !== "node.exe" ||
        !fso.FileExists(nodeExe) || !fso.FileExists(watcherPath)) return 2;

    var shell = new ActiveXObject("WScript.Shell");
    // The installer probes only the local Node runtime, not the watcher.
    var exitCode = shell.Run('"' + nodeExe + '"' + (probe ? " --version" : ' "' + watcherPath + '"'), 0, true);
    if (typeof exitCode !== "number" || !isFinite(exitCode) || Math.floor(exitCode) !== exitCode ||
        exitCode < -2147483648 || exitCode > 4294967295) return 4;
    // A distinct result proves the probe actually reached this script.
    return probe ? (exitCode === 0 ? 37 : 5) : (exitCode | 0);
}

var result;
try {
    result = runWatcher();
} catch (error) {
    // COM creation / process launch failure. Never report success.
    result = 3;
}
WScript.Quit(result);
