# Quick FTP Creator

一款基于 Electron + React 开发的极速本地 FTP 服务器工具，拥有现代化的液态玻璃（Liquid Glass）设计风格和极佳的用户交互体验。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-2.0.0-orange.svg)
![Design](https://img.shields.io/badge/Design-CHENJ-red.svg)

## ✨ 特性

- **现代化 UI 设计**：采用液态玻璃风格，支持景深动画、视差背景和鼠标跟随的边框高光效果。
- **性能模式**：支持一键开启性能模式，关闭所有动效以降低资源占用。
- **智能 IP 填充**：启动时自动获取并填充本机局域网 IP，方便快速共享。
- **灵活配置**：
  - 支持自定义端口、用户名和密码（支持匿名访问）。
  - 支持一键选择本地根目录。
  - 实时日志查看功能。
- **高度自定义**：支持界面不透明度调节、窗口尺寸自定义及一键重置。
- **国际化支持**：完美支持中英文双语切换。
- **托盘支持**：支持关闭时隐藏到系统托盘，保持后台持续运行。

## 🛠️ 技术栈

- **Frontend**: React, Tailwind CSS, Framer Motion, Lucide React
- **Runtime**: Electron
- **FTP Server**: ftp-srv
- **Language**: TypeScript
- **Internationalization**: i18next

## 🚀 快速开始

### 环境要求

- [Node.js](https://nodejs.org/) (建议 v16+)
- npm 或 yarn

### 安装与运行

1. 克隆仓库：
   ```bash
   git clone https://github.com/Chen-JjinG/Quick-FTP-Creator.git
   cd Quick-FTP-Creator
   ```

2. 安装依赖：
   ```bash
   npm install
   ```

3. 启动开发环境：
   ```bash
   npm run dev
   ```

4. 构建打包：
   ```bash
   npm run build
   ```

## 🎨 设计声明

本程序由 **DESIGN BY CHENJ** 倾情打造，专注于极致的视觉表现与简洁的操作逻辑。

## 📄 开源协议

本项目采用 [MIT License](LICENSE) 协议。
