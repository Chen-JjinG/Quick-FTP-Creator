import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      "app_title": "Quick FTP",
      "server_config": "Server Configuration",
      "host": "Host",
      "port": "Port",
      "username": "Username",
      "password": "Password",
      "root_path": "Root Path",
      "browse": "Browse",
      "start": "Start Server",
      "stop": "Stop Server",
      "status": "Status",
      "running": "Running",
      "stopped": "Stopped",
      "logs": "Server Logs",
      "anonymous_hint": "Leave username/password empty for anonymous access",
      "config_saved": "Configuration saved",
      "start_failed": "Failed to start server: {{error}}",
      "select_path": "Please select a root path",
      "language": "Language",
      "settings": "Settings",
      "close_title": "Close Application",
      "close_message": "Do you want to exit or run in background?",
      "run_background": "Run in Background",
      "exit_app": "Exit Application",
      "show_app": "Show Window",
      "quit": "Quit",
      "cancel": "Cancel",
      "server_started": "Server started on ftp://{{host}}:{{port}}",
      "server_stopped": "Server stopped",
      "stop_failed": "Failed to stop server: {{error}}",
      "opacity": "Opacity",
      "performance_mode": "Performance Mode",
      "resolution": "Resolution",
      "reset": "Reset",
      "minimize_to_tray": "Minimize to Tray",
      "on_window_close": "On Window Close",
      "done": "Done",
      "dont_remind": "Don't remind me",
      "server_logs": "Server Logs",
      "start_server": "Start Server"
    }
  },
  zh: {
    translation: {
      "app_title": "极速 FTP",
      "server_config": "服务器配置",
      "host": "主机地址",
      "port": "端口",
      "username": "用户名",
      "password": "密码",
      "root_path": "根目录",
      "browse": "浏览",
      "start": "启动服务",
      "stop": "停止服务",
      "status": "状态",
      "running": "运行中",
      "stopped": "已停止",
      "logs": "服务器日志",
      "anonymous_hint": "用户名和密码留空则允许匿名访问",
      "config_saved": "配置已保存",
      "start_failed": "启动失败: {{error}}",
      "select_path": "请选择根目录",
      "language": "语言",
      "settings": "设置",
      "close_title": "关闭应用",
      "close_message": "您希望直接退出程序，还是在后台继续运行？",
      "run_background": "后台运行",
      "exit_app": "直接退出",
      "show_app": "显示窗口",
      "quit": "退出程序",
      "cancel": "取消",
      "server_started": "服务已在 ftp://{{host}}:{{port}} 启动",
      "server_stopped": "服务已停止",
      "stop_failed": "停止服务失败: {{error}}",
      "opacity": "不透明度",
      "performance_mode": "性能模式",
      "resolution": "分辨率",
      "reset": "重置",
      "minimize_to_tray": "关闭时隐藏到托盘",
      "on_window_close": "关闭窗口时",
      "done": "完成",
      "dont_remind": "不再提醒",
      "server_logs": "运行日志",
      "start_server": "启动服务"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: "zh", // default language
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
