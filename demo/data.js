// Sample data for the demo: made up, nothing read from a real machine.

// Launcher apps: name, comment, keywords, command (the program decides the
// ranking, as on the real launcher), an icon from lucide and a tile colour.
export const APPS = [
  { name: "Firefox", comment: "Browse the web", keywords: ["browser", "web"], command: ["firefox", "%u"], icon: "globe", color: "#ff7a1a" },
  { name: "Files", comment: "Access and organize files", keywords: ["folder", "nautilus"], command: ["nautilus", "--new-window"], icon: "folder", color: "#4c9aff" },
  { name: "kitty", comment: "Fast, feature-rich, GPU based terminal", keywords: ["terminal", "shell"], command: ["kitty"], icon: "terminal", color: "#a8a29e" },
  { name: "Visual Studio Code", comment: "Code Editing. Redefined.", keywords: ["vscode"], command: ["/usr/share/code/code", "%F"], icon: "code", color: "#4c9aff" },
  { name: "Gcode Viewer", comment: "View 3D printer G-code toolpaths", keywords: ["gcode", "3d printing"], command: ["gcode-viewer", "%f"], icon: "box", color: "#2ee6d6" },
  { name: "Settings", comment: "Every option of the shell and Hyprland", keywords: ["preferences", "control"], command: ["settings"], icon: "settings", color: "#ff7a1a" },
  { name: "Calculator", comment: "Perform arithmetic, scientific or financial calculations", keywords: ["math"], command: ["gnome-calculator"], icon: "calculator", color: "#ffc531" },
  { name: "Camera", comment: "Take pictures and videos", keywords: ["webcam", "photo"], command: ["snapshot"], icon: "camera", color: "#b57bff" },
  { name: "Text Editor", comment: "Edit text files", keywords: ["notepad", "write"], command: ["gnome-text-editor"], icon: "file-text", color: "#2ee59d" },
  { name: "Disk Usage Analyzer", comment: "Check folder sizes and available disk space", keywords: ["storage", "baobab"], command: ["baobab"], icon: "pie-chart", color: "#2ee59d" },
  { name: "mpv Media Player", comment: "Play movies and songs", keywords: ["video", "music"], command: ["mpv", "--player-operation-mode=pseudo-gui"], icon: "play", color: "#b57bff" },
  { name: "Steam", comment: "Application for managing and playing games", keywords: ["games"], command: ["steam"], icon: "gamepad-2", color: "#4c9aff" },
  { name: "Thunderbird", comment: "Read and write email", keywords: ["mail", "email"], command: ["thunderbird"], icon: "mail", color: "#4c9aff" },
  { name: "btop", comment: "Resource monitor", keywords: ["system monitor", "top"], command: ["kitty", "btop"], icon: "activity", color: "#ff4d5e" },
  { name: "Image Viewer", comment: "Browse and rotate images", keywords: ["pictures", "photos"], command: ["eog"], icon: "image", color: "#ff6fb5" },
  { name: "OBS Studio", comment: "Live streaming and recording", keywords: ["record", "stream"], command: ["obs"], icon: "video", color: "#a8a29e" },
];

// The clipboard history the gallery shows too (gallery-shots.sh).
export const CLIPBOARD = [
  "Remember to rebase before opening the PR",
  "ssh deploy@staging.example.com",
  "SELECT id, email FROM users WHERE active = true;",
  "#ff7a1a",
  "sudo dnf upgrade --refresh",
  "Meeting notes: ship the new theme on Friday",
  "https://example.com/docs/getting-started",
  "git switch -c feature/rounded-corners",
];

export const BLUETOOTH = [
  { name: "Wireless Mouse", icon: "mouse", connected: true },
  { name: "Earbuds Pro", icon: "headphones", connected: true },
  { name: "Keyboard K380", icon: "keyboard", connected: false },
  { name: "JBL Speaker", icon: "speaker", connected: false },
];

export const PROCESSES = ["Hyprland", "qs", "firefox", "kitty", "pipewire", "wireplumber", "fish", "systemd", "NetworkManager", "btop"];

// Wallpapers: gradients, so the demo needs no pictures it may not share.
export const WALLPAPERS = [
  "radial-gradient(1100px 700px at 18% 22%, #c2410c 0%, transparent 60%), radial-gradient(900px 650px at 85% 78%, #9a3412 0%, transparent 62%), radial-gradient(700px 500px at 60% 30%, #44403c 0%, transparent 70%), linear-gradient(135deg, #292524, #0c0a09)",
  "radial-gradient(1000px 700px at 75% 20%, #0f766e 0%, transparent 60%), radial-gradient(900px 700px at 15% 85%, #1d4ed8 0%, transparent 62%), linear-gradient(160deg, #1e293b, #0c0a09)",
  "radial-gradient(900px 600px at 30% 70%, #6d28d9 0%, transparent 60%), radial-gradient(900px 600px at 80% 20%, #be185d 0%, transparent 60%), linear-gradient(135deg, #27272a, #0c0a09)",
];

// Events on the day panel's calendar: day of the month and a title.
export const EVENTS = [
  { day: 3, title: "Dentist" },
  { day: 7, title: "Release notes due" },
  { day: 12, title: "Team lunch" },
  { day: 18, title: "Ship the new theme" },
  { day: 24, title: "Birthday" },
];
