"""Desktop launcher for the ToolShop Playwright suite."""
import os
from pathlib import Path
from queue import Empty, Queue
import re
import shutil
import signal
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Event, Thread
import tkinter as tk
from tkinter import ttk
from tkinter.scrolledtext import ScrolledText

ROOT = Path(__file__).resolve().parent
SEPARATOR = " › "
CLI = ROOT / "node_modules/@playwright/test/cli.js"
ALL = "All suites"
FILES = "All files"


def test_command(suite, spec, headed, preview):
    args = ["node", str(CLI), "test"]
    if suite != ALL:
        args.append("--project=" + suite)
    if spec != FILES:
        args.append(r"(?:^|[\\/])" + re.escape(spec) + "$")
    if preview:
        args += ["--list", "--reporter=list"]
    elif headed:
        args.append("--headed")
    return args


class Launcher:
    def __init__(self, root):
        self.root = root
        root.title("ToolShop | Test orchestrator")
        root.minsize(760, 580)
        root.geometry("1000x740")
        root.protocol("WM_DELETE_WINDOW", self.close)
        self.events = Queue()
        self.cancel = Event()
        self.worker = None
        self.closing = False
        self.auto = tk.BooleanVar(value=True)
        self.headed = tk.BooleanVar()
        self.status = tk.StringVar(value="Ready")
        frame = ttk.Frame(root, padding=18)
        frame.pack(fill="both", expand=True)
        title = ttk.Frame(frame)
        title.pack(fill="x")
        ttk.Label(title, text="ToolShop   /   Test runner",
                  font=("Segoe UI", 17, "bold")).pack(side="left")
        restart = ttk.Button(title, text="Restart GUI", command=self.restart)
        restart.pack(side="right")
        row = ttk.Frame(frame)
        row.pack(fill="x", pady=14)
        self.tests = []
        ttk.Label(row, text="Suite").pack(side="left")
        self.suite = ttk.Combobox(row, values=[ALL], width=16, state="readonly")
        self.suite.current(0)
        self.suite.pack(side="left", padx=8)
        self.suite.bind("<<ComboboxSelected>>", self.update_specs)
        ttk.Label(row, text="Spec").pack(side="left")
        self.spec = ttk.Combobox(row, state="readonly")
        self.spec.pack(side="left", padx=8, expand=True, fill="x")
        self.spec.bind("<<ComboboxSelected>>", self.show_tests)
        refresh = ttk.Button(row, text="Refresh tests", command=lambda: self.start("refresh"))
        refresh.pack(side="right")
        header = ttk.Frame(frame)
        header.pack(fill="x")
        self.summary = tk.StringVar()
        ttk.Label(header, textvariable=self.summary).pack(side="left")
        clear = ttk.Button(header, text="Clear selection", command=self.clear_selection)
        clear.pack(side="right")
        self.debug = ttk.Button(header, text="Debug test", command=lambda: self.start("debug"))
        self.debug.pack(side="right", padx=8)
        pane = ttk.Frame(frame)
        pane.pack(fill="both", expand=True, pady=8)
        self.cases = tk.Listbox(pane, selectmode="multiple", exportselection=False,
                                height=9, font=("Segoe UI", 10), activestyle="none")
        vertical = ttk.Scrollbar(pane, command=self.cases.yview)
        horizontal = ttk.Scrollbar(pane, orient="horizontal", command=self.cases.xview)
        self.cases.configure(yscrollcommand=vertical.set, xscrollcommand=horizontal.set)
        vertical.pack(side="right", fill="y")
        horizontal.pack(side="bottom", fill="x")
        self.cases.pack(fill="both", expand=True)
        self.cases.bind("<<ListboxSelect>>", self.update_count)
        self.update_specs()
        options = ttk.Frame(frame)
        options.pack(fill="x")
        auto = ttk.Checkbutton(options, text="Start Docker before tests", variable=self.auto)
        headed = ttk.Checkbutton(options, text="Show browser", variable=self.headed)
        for widget in (auto, headed):
            widget.pack(side="left", padx=(0, 20))
        actions = ttk.Frame(frame)
        actions.pack(fill="x", pady=14)
        self.controls = [auto, headed, self.suite, self.spec, refresh, clear, restart]
        for label, mode in [("Start Docker", "docker"), ("Stop Docker", "docker-stop"),
                            ("Open Codegen", "codegen"),
                            ("Preview tests", "preview"),
                            ("Run tests", "run")]:
            button = ttk.Button(actions, text=label, command=lambda m=mode: self.start(m))
            button.pack(side="left", padx=(0, 8))
            self.controls.append(button)
        self.stop = ttk.Button(actions, text="Cancel task", command=self.cancel.set, state="disabled")
        self.stop.pack(side="left")
        self.log = ScrolledText(frame, bg="#122134", fg="#e3eef9", font=("Consolas", 10),
                                height=10, wrap="word", state="disabled", padx=10, pady=10)
        self.log.pack(fill="both", expand=True)
        ttk.Label(frame, textvariable=self.status).pack(anchor="w", pady=(8, 0))
        root.after(60, self.poll)

        self.start("refresh")

    def update_specs(self, event=None, keep=None):
        suite = self.suite.get()
        files = sorted({str(Path(file).relative_to(suite)) for project, file, _ in self.tests
                        if project == suite})
        self.spec.configure(values=[FILES, *files])
        self.spec.set(keep if keep in files else FILES)
        self.spec.state(["!disabled" if files else "disabled"])

        self.show_tests()

    def show_tests(self, event=None):
        self.cases.delete(0, "end")
        self.visible = []
        suite, spec = self.suite.get(), self.spec.get()
        for project, file, title in self.tests:
            if suite not in (ALL, project) or (spec != FILES and Path(file) != Path(project) / spec):
                continue
            self.visible.append((project, file, title))
            prefix = f"[{project}] " if suite == ALL else ""
            if spec == FILES:
                prefix += file + SEPARATOR
            self.cases.insert("end", prefix + title)
        self.update_count()

    def clear_selection(self):
        self.cases.selection_clear(0, "end")
        self.update_count()

    def update_count(self, event=None):
        count = len(self.cases.curselection())
        self.debug.state(["!disabled" if count == 1 and not self.worker else "disabled"])
        self.summary.set(f"{count} selected of {len(self.visible)}" if count else
                         f"All {len(self.visible)} tests in scope   ›   Click to select one or more")

    def start(self, mode):
        if self.worker:
            return
        selected = [self.visible[i] for i in self.cases.curselection()]
        command = test_command(self.suite.get(), self.spec.get(), self.headed.get(), mode == "preview")
        if mode == "debug":
            if len(selected) != 1:
                return
            command.append("--debug=inspector")
        docker = mode == "docker" or (mode in ("run", "debug", "codegen") and self.auto.get())
        self.debug.state(["disabled"])
        self.cancel.clear()
        for widget in self.controls:
            widget.state(["disabled"])
        self.stop.state(["!disabled"])
        self.status.set("Running…")
        self.worker = Thread(target=self.run, args=(mode, docker, command, selected))
        self.worker.start()

    def run(self, mode, docker, command, selected):
        result = "Finished"
        try:
            if mode == "refresh":
                lines = []
                self.execute(test_command(ALL, FILES, False, True), lines)
                tests = []
                for line in lines:
                    match = re.fullmatch(r"\[(.+?)\] › (.+?):\d+:\d+ › (.+)", line.strip())
                    if match and match[1] not in {"setup", "preflight"}:
                        tests.append(match.groups())
                if not tests:
                    raise RuntimeError("No runnable tests discovered")
                self.events.put(("tests", (tests, set(selected))))
                result = f"Found {len(tests)} tests"
                return
            if mode == "docker-stop":
                self.execute([shutil.which("npm") or "npm", "run", "docker:stop"])
                result = "ToolShop containers stopped"
                return
            if docker:
                self.execute([shutil.which("npm") or "npm", "run", "docker:up"])
                result = "ToolShop is ready"
            if mode == "codegen":
                self.execute(["node", "codegen.js"])
                result = "Codegen closed"
                return
            if mode != "docker":
                if selected:
                    with TemporaryDirectory() as folder:
                        listing = Path(folder) / "selected.txt"
                        listing.write_text("".join(
                            f"[{project}] › {file} › {title}\n" for project, file, title in selected
                        ), encoding="utf-8")
                        self.execute([*command, "--test-list", str(listing)])
                else:
                    self.execute(command)
                result = "Preview complete" if "--list" in command else "Tests passed"
        except Exception as exc:
            result = f"Failed — {exc}"
        finally:
            self.events.put(("done", "Task cancelled" if self.cancel.is_set() else result))

    def execute(self, args, capture=None):
        if self.cancel.is_set():
            return
        self.events.put(("log", "\n> " + " ".join(args) + "\n"))
        with subprocess.Popen(args, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              encoding="utf-8", errors="replace", start_new_session=os.name != "nt",
                              creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                              env={**os.environ, "NO_COLOR": "1"}) as process:
            def stream():
                for line in process.stdout:
                    if capture is None:
                        self.events.put(("log", line))
                    else:
                        capture.append(line)
            reader = Thread(target=stream, daemon=True)
            reader.start()
            while process.poll() is None:
                if self.cancel.wait(0.15):
                    if os.name == "nt":
                        subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"],
                                       capture_output=True, creationflags=subprocess.CREATE_NO_WINDOW)
                    else:
                        os.killpg(process.pid, signal.SIGTERM)
                    break
            code = process.wait()
            reader.join(timeout=1)
            if code:
                if capture:
                    self.events.put(("log", "".join(capture)))
                raise RuntimeError(f"command exited with code {code}")

    def poll(self):
        self.log.configure(state="normal")
        for _ in range(250):
            try:
                kind, message = self.events.get_nowait()
            except Empty:
                break
            if kind == "tests":
                self.tests, saved_selection = message
                suites = sorted({project for project, _, _ in self.tests})
                self.suite.configure(values=[ALL, *suites])
                if self.suite.get() not in suites:
                    self.suite.set(ALL)
                self.cases.configure(state="normal")
                self.update_specs(keep=self.spec.get())
                for index, case in enumerate(self.visible):
                    if case in saved_selection:
                        self.cases.selection_set(index)
                self.update_count()
                continue
            if kind == "done":
                self.cases.configure(state="normal")
                self.worker = None
                self.status.set(message)
                for widget in self.controls:
                    widget.state(["!disabled"])
                if self.suite.get() == ALL:
                    self.spec.state(["disabled"])
                if not self.visible:
                    for button in self.controls[-2:]:
                        button.state(["disabled"])
                self.stop.state(["disabled"])
                self.update_count()
                message += "\n"
            self.log.insert("end", message)
            self.log.see("end")
        self.log.configure(state="disabled")
        if self.closing and not self.worker:
            self.root.destroy()
        else:
            self.root.after(60, self.poll)

    def restart(self):
        if self.worker or self.closing:
            return
        try:
            subprocess.Popen([sys.executable, str(Path(__file__).resolve())], cwd=ROOT)
        except OSError as exc:
            self.status.set(f"Restart failed — {exc}")
            return
        self.root.destroy()

    def close(self):
        self.closing = True
        self.cancel.set()


if __name__ == "__main__":
    window = tk.Tk()
    Launcher(window)
    window.mainloop()
