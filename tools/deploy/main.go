package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

var sshOpts = []string{
	"-o", "ServerAliveInterval=15",
	"-o", "ServerAliveCountMax=30",
	"-o", "TCPKeepAlive=yes",
	"-o", "BatchMode=yes",
}

func isTTY() bool {
	fi, err := os.Stdout.Stat()
	if err != nil {
		return false
	}
	return (fi.Mode() & os.ModeCharDevice) != 0
}

func colorize(code, text string) string {
	if !isTTY() {
		return text
	}
	return code + text + "\033[0m"
}

func cCyan(t string) string   { return colorize("\033[0;36m", t) }
func cGreen(t string) string  { return colorize("\033[0;32m", t) }
func cYellow(t string) string { return colorize("\033[1;33m", t) }
func cRed(t string) string    { return colorize("\033[0;31m", t) }

func envOrDefault(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

// detectAppName extracts the application slug from api/go.mod (e.g. "module kingmobilindo/api" -> "kingmobilindo")
// unless APP_NAME is explicitly provided via environment variable.
func detectAppName() string {
	if v := strings.TrimSpace(os.Getenv("APP_NAME")); v != "" {
		return v
	}
	data, err := os.ReadFile("api/go.mod")
	if err == nil {
		for _, line := range strings.Split(string(data), "\n") {
			line = strings.TrimSpace(line)
			if strings.HasPrefix(line, "module ") {
				modPath := strings.TrimSpace(strings.TrimPrefix(line, "module "))
				parts := strings.Split(strings.Trim(modPath, "/"), "/")
				if len(parts) >= 2 && parts[len(parts)-1] == "api" {
					return parts[len(parts)-2]
				}
				if len(parts) > 0 && parts[0] != "" {
					return parts[0]
				}
			}
		}
	}
	return "app"
}

func progressFilePath(appName string) string {
	return fmt.Sprintf("/tmp/.deploy_progress_%s.json", appName)
}

func logProgress(appName, stage, icon string) {
	payload := map[string]any{
		"stage":     stage,
		"icon":      icon,
		"timestamp": time.Now().Unix(),
	}
	b, err := json.Marshal(payload)
	if err != nil {
		return
	}
	_ = os.WriteFile(progressFilePath(appName), b, 0o644)
}

func cleanupProgress(appName string) {
	_ = os.Remove(progressFilePath(appName))
}

func runCmdCapture(name string, args ...string) (string, string, int) {
	var stdout, stderr bytes.Buffer
	cmd := exec.Command(name, args...)
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	err := cmd.Run()
	code := 0
	if err != nil {
		if exitErr, ok := err.(*exec.ExitError); ok {
			code = exitErr.ExitCode()
		} else {
			code = 1
		}
	}
	return stdout.String(), stderr.String(), code
}

func mustRun(appName, name string, args ...string) {
	cmd := exec.Command(name, args...)
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	if err := cmd.Run(); err != nil {
		fmt.Fprintln(os.Stderr, cRed(fmt.Sprintf("ERROR: Command failed (%s %s): %v", name, strings.Join(args, " "), err)))
		cleanupProgress(appName)
		if exitErr, ok := err.(*exec.ExitError); ok {
			os.Exit(exitErr.ExitCode())
		}
		os.Exit(1)
	}
}

func mustCapture(appName, name string, args ...string) string {
	out, errOut, code := runCmdCapture(name, args...)
	if code != 0 {
		msg := strings.TrimSpace(errOut)
		if msg == "" {
			msg = fmt.Sprintf("Exit code %d", code)
		}
		fmt.Fprintln(os.Stderr, cRed(fmt.Sprintf("ERROR: Command failed (%s %s): %s", name, strings.Join(args, " "), msg)))
		cleanupProgress(appName)
		os.Exit(code)
	}
	return out
}

func runSSHScript(host, script string) error {
	args := append(append([]string{}, sshOpts...), host, "bash -s")
	cmd := exec.Command("ssh", args...)
	cmd.Stdin = strings.NewReader(script)
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	return cmd.Run()
}

func markResolvedIncidents(appName string) {
	home, err := os.UserHomeDir()
	if err != nil {
		return
	}
	historyFile := filepath.Join(home, ".cache", "deploy-error-history.json")
	raw, err := os.ReadFile(historyFile)
	if err != nil {
		return
	}
	var data map[string]struct {
		App     string `json:"app"`
		Applied bool   `json:"applied"`
	}
	if err := json.Unmarshal(raw, &data); err != nil {
		fmt.Printf("Warning saat menandai resolusi error: %v\n", err)
		return
	}
	for hash, item := range data {
		if item.App == appName && !item.Applied {
			fmt.Printf("✅ Menandai error [%s] sebagai applied...\n", hash)
			_ = exec.Command("agy-review-server", "apply", hash).Run()
		}
	}
}

func main() {
	tag := time.Now().Format("v20060102-150405")
	if len(os.Args) > 1 && !strings.HasPrefix(os.Args[1], "-") && strings.TrimSpace(os.Args[1]) != "" {
		tag = os.Args[1]
	}

	allowOpenPR := false
	for _, arg := range os.Args[1:] {
		if arg == "--force" || arg == "-f" {
			allowOpenPR = true
		}
	}

	appName := detectAppName()
	deployHost := envOrDefault("DEPLOY_HOST", "pangestu@103.157.96.90")
	registry := envOrDefault("REGISTRY", "registry.ajiepangestu.com")
	apiImage := fmt.Sprintf("%s/%s-api", registry, appName)
	webImage := fmt.Sprintf("%s/%s-web", registry, appName)
	sessionPrefix := appName
	if len(sessionPrefix) > 4 {
		sessionPrefix = sessionPrefix[:4]
	}
	sessionName := fmt.Sprintf("%s-deploy-%s", sessionPrefix, tag)
	logFile := fmt.Sprintf("/tmp/%s.log", sessionName)

	logProgress(appName, "Memeriksa preflight, branch main, & pending PR...", "🔍")
	fmt.Println(cCyan(strings.Repeat("=", 52)))
	fmt.Println(cCyan(fmt.Sprintf("  %s Production Release: %s", strings.ToUpper(appName[:1])+appName[1:], tag)))
	fmt.Println(cCyan(strings.Repeat("=", 52)))

	// 1. Preflight Validation
	fmt.Println(cCyan("\n[1/5] Running preflight checks..."))
	if !regexp.MustCompile(`^v\d{8}-\d{6}$`).MatchString(tag) {
		fmt.Println(cRed(fmt.Sprintf("ERROR: TAG must match vYYYYMMDD-HHMMSS (got: %s)", tag)))
		os.Exit(1)
	}

	if _, _, code := runCmdCapture("docker", "info"); code != 0 {
		fmt.Println(cRed("ERROR: Docker daemon is not accessible locally."))
		os.Exit(1)
	}

	sshCheckArgs := append(append([]string{}, sshOpts...), deployHost, "true")
	if _, _, code := runCmdCapture("ssh", sshCheckArgs...); code != 0 {
		fmt.Println(cRed(fmt.Sprintf("ERROR: SSH access to %s failed.", deployHost)))
		os.Exit(1)
	}

	currentBranch := strings.TrimSpace(mustCapture(appName, "git", "rev-parse", "--abbrev-ref", "HEAD"))
	if currentBranch != "main" {
		fmt.Println(cRed(fmt.Sprintf("ERROR: Deploy produksi HANYA diizinkan dari branch 'main' (saat ini di branch '%s').", currentBranch)))
		fmt.Println(cYellow("Silakan pindah ke branch main terlebih dahulu: git checkout main && git pull origin main"))
		os.Exit(1)
	}

	fmt.Println(cCyan("Memeriksa sinkronisasi dengan origin/main..."))
	mustRun(appName, "git", "fetch", "origin", "main", "--quiet")
	behindStr := strings.TrimSpace(mustCapture(appName, "git", "rev-list", "--count", "HEAD..origin/main"))
	if behind, err := strconv.Atoi(behindStr); err == nil && behind > 0 {
		fmt.Println(cRed(fmt.Sprintf("ERROR: Branch 'main' lokal tertinggal %d commit dari origin/main di GitHub.", behind)))
		fmt.Println(cYellow("Jalankan 'git pull origin main' sebelum melakukan deploy."))
		os.Exit(1)
	}

	fmt.Println(cCyan("Memeriksa status perbaikan & Pull Request terbuka..."))
	prOut, _, prCode := runCmdCapture("gh", "pr", "list", "--state", "open", "--limit", "5", "--json", "number,title")
	if prCode == 0 && strings.TrimSpace(prOut) != "" {
		var prs []struct {
			Number int    `json:"number"`
			Title  string `json:"title"`
		}
		if err := json.Unmarshal([]byte(prOut), &prs); err == nil && len(prs) > 0 {
			fmt.Println(cYellow("⚠️ PERHATIAN: Ditemukan Pull Request perbaikan yang masih OPEN di GitHub:"))
			for _, p := range prs {
				fmt.Println(cYellow(fmt.Sprintf("  • PR #%d: %s", p.Number, p.Title)))
			}
			fmt.Println(cYellow("ℹ️ PR di atas belum di-merge ke main, sehingga belum masuk ke dalam rilis ini."))
			if !allowOpenPR {
				if fi, err := os.Stdin.Stat(); err == nil && (fi.Mode()&os.ModeCharDevice) != 0 {
					fmt.Print("Tetap lanjutkan deploy tanpa PR tersebut? (y/N): ")
					reader := bufio.NewReader(os.Stdin)
					ans, _ := reader.ReadString('\n')
					if strings.ToLower(strings.TrimSpace(ans)) != "y" {
						fmt.Println(cRed("Deploy dibatalkan. Silakan merge PR terlebih dahulu di GitHub."))
						os.Exit(1)
					}
				} else {
					time.Sleep(3 * time.Second)
				}
			}
		} else {
			fmt.Println(cGreen("✓ Tidak ada PR perbaikan pending (semua PR telah di-merge)."))
		}
	} else {
		fmt.Println(cGreen("✓ Tidak ada PR perbaikan pending (semua PR telah di-merge)."))
	}

	status := strings.TrimSpace(mustCapture(appName, "git", "status", "--porcelain", "--", "api", "web"))
	if status != "" {
		fmt.Println(cRed("ERROR: Working tree has uncommitted changes in api/ or web/. Commit first."))
		os.Exit(1)
	}
	fmt.Println(cGreen("✓ Preflight passed (Branch: main & Up-to-date with GitHub)."))

	// 2. Fetch server runtime config
	fmt.Println(cCyan("\n[2/5] Fetching server runtime configuration..."))
	vapidScript := fmt.Sprintf(
		"python3 -c \"import json; print(json.load(open('/code/deployment/apps/%s/secrets.json'))['VAPID_PUBLIC_KEY'])\"",
		appName,
	)
	vapidArgs := append(append([]string{}, sshOpts...), deployHost, vapidScript)
	publicKey := strings.TrimSpace(mustCapture(appName, "ssh", vapidArgs...))
	if publicKey == "" {
		fmt.Println(cRed("ERROR: Failed to retrieve VAPID_PUBLIC_KEY from server."))
		os.Exit(1)
	}
	fmt.Println(cGreen("✓ VAPID configuration loaded."))

	// 3. Build Docker images locally
	fmt.Println(cCyan("\n[3/5] Building local Docker production images..."))
	fmt.Println(cCyan(fmt.Sprintf("Building API (%s:%s)...", apiImage, tag)))
	logProgress(appName, "Membangun Docker image backend Go API...", "🐳")
	mustRun(appName,
		"docker", "build", "--network=host", "--quiet", "--target", "production",
		"-t", fmt.Sprintf("%s:%s", apiImage, tag),
		"-t", fmt.Sprintf("%s:latest", apiImage),
		"./api",
	)

	fmt.Println(cCyan(fmt.Sprintf("Building Web (%s:%s)...", webImage, tag)))
	logProgress(appName, "Membangun Docker image frontend Web (Next.js)...", "🌐")
	mustRun(appName,
		"docker", "build", "--network=host", "--quiet", "--target", "prod",
		"--build-arg", fmt.Sprintf("NEXT_PUBLIC_VAPID_PUBLIC_KEY=%s", publicKey),
		"--build-arg", fmt.Sprintf("NEXT_PUBLIC_APP_VERSION=%s", tag),
		"-t", fmt.Sprintf("%s:%s", webImage, tag),
		"-t", fmt.Sprintf("%s:latest", webImage),
		"./web",
	)
	fmt.Println(cGreen("✓ Local Docker images built successfully."))

	// 4. Push Docker images to registry
	fmt.Println(cCyan(fmt.Sprintf("\n[4/5] Pushing images to %s...", registry)))
	logProgress(appName, "Mengunggah Docker images ke private registry...", "🚀")
	images := []string{
		fmt.Sprintf("%s:%s", apiImage, tag),
		fmt.Sprintf("%s:latest", apiImage),
		fmt.Sprintf("%s:%s", webImage, tag),
		fmt.Sprintf("%s:latest", webImage),
	}
	for _, img := range images {
		mustRun(appName, "docker", "push", img)
	}
	fmt.Println(cGreen("✓ Images pushed to registry."))

	_, _, _ = runCmdCapture("docker", "rmi", fmt.Sprintf("%s:%s", apiImage, tag), fmt.Sprintf("%s:%s", webImage, tag))
	_, _, _ = runCmdCapture("docker", "image", "prune", "-f")
	fmt.Println(cGreen("✓ Local versioned images cleaned up."))

	// 5. Execute deployment inside server-side tmux session
	fmt.Println(cCyan("\n[5/5] Executing deployment on server via background session..."))
	logProgress(appName, "Updating service in Docker Swarm on server...", "🔄")

	remoteInit := fmt.Sprintf(`set -e
tmux kill-session -t "%s" 2>/dev/null || true
rm -f "%s"
tmux new-session -d -s "%s" "bash -c 'set -o pipefail; cd /code/deployment && /code/deployment/bin/infractl deploy --app %s --tag \"%s\" 2>&1 | tee \"%s\"; echo DEPLOY_STATUS=\$? >> \"%s\"'"
`, sessionName, logFile, sessionName, appName, tag, logFile, logFile)
	if err := runSSHScript(deployHost, remoteInit); err != nil {
		fmt.Fprintln(os.Stderr, cRed(fmt.Sprintf("ERROR: Failed to start remote deploy session: %v", err)))
		cleanupProgress(appName)
		os.Exit(1)
	}
	fmt.Println(cYellow(fmt.Sprintf("Deploy job running in server session '%s'. Streaming logs...\n", sessionName)))

	waitScript := fmt.Sprintf(`for i in $(seq 1 30); do
    if [ -f "%s" ]; then exit 0; fi
    sleep 1
done
exit 1
`, logFile)
	if err := runSSHScript(deployHost, waitScript); err != nil {
		fmt.Fprintln(os.Stderr, cRed("ERROR: Timed out waiting for remote deploy log file."))
		cleanupProgress(appName)
		os.Exit(1)
	}

	streamArgs := append(append([]string{}, sshOpts...), deployHost, fmt.Sprintf("tail -n +1 -f '%s' | sed '/^DEPLOY_STATUS=/q'", logFile))
	streamCmd := exec.Command("ssh", streamArgs...)
	stdoutPipe, err := streamCmd.StdoutPipe()
	if err == nil {
		streamCmd.Stderr = os.Stderr
		if startErr := streamCmd.Start(); startErr == nil {
			_, _ = io.Copy(os.Stdout, stdoutPipe)
			_ = streamCmd.Wait()
		}
	}

	statusArgs := append(append([]string{}, sshOpts...), deployHost, fmt.Sprintf("grep '^DEPLOY_STATUS=' '%s' | tail -n1 | cut -d= -f2", logFile))
	deployStatus := strings.TrimSpace(mustCapture(appName, "ssh", statusArgs...))

	cleanupArgs := append(append([]string{}, sshOpts...), deployHost, fmt.Sprintf("tmux kill-session -t '%s' 2>/dev/null || true; rm -f '%s'", sessionName, logFile))
	_, _, _ = runCmdCapture("ssh", cleanupArgs...)

	cleanupProgress(appName)
	if deployStatus != "0" {
		fmt.Println(cRed(fmt.Sprintf("\nDeployment server gagal dengan status: %s", deployStatus)))
		if code, convErr := strconv.Atoi(deployStatus); convErr == nil {
			os.Exit(code)
		}
		os.Exit(1)
	}

	markResolvedIncidents(appName)

	fmt.Println(cGreen("\n" + strings.Repeat("=", 52)))
	fmt.Println(cGreen(fmt.Sprintf("  %s %s deployed and verified!  ", strings.ToUpper(appName[:1])+appName[1:], tag)))
	fmt.Println(cGreen(strings.Repeat("=", 52)))
}
