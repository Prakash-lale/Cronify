# Cronify 🕐

> **A powerful Unix cron expression debugger and visual builder for developers**

Cronify helps you create, validate, and understand cron expressions with real-time execution previews, DST awareness, and strict Unix cron validation.

## ✨ Features

- 🔍 **Real-time Validation**: Field-specific error messages with strict Unix cron syntax checking
- 📅 **Execution Timeline**: Preview upcoming executions with timezone and DST analysis
- 🎨 **Visual Builder**: Create cron expressions through an intuitive guided interface
- 🌍 **DST Aware**: Full-year daylight saving time detection and warnings
- 📱 **Responsive Design**: Beautiful, modern UI that works on all devices
- ⚡ **Static Site**: No server required - deploy anywhere

## 🚀 Quick Start

### Prerequisites

- Node.js 18 or higher
- npm or yarn package manager

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/Cronify.git
cd Cronify

# Install dependencies
npm install
```

### Development

```bash
# Start the development server
npm run dev
```

Open http://localhost:5173 in your browser

### Build for Production

```bash
# Build the project
npm run build

# Preview the production build locally
npm run preview
```

## 📖 Usage

### Cron Debugger

1. Navigate to the Debugger tab
2. Enter a cron expression (e.g., `*/5 * * * *`)
3. View real-time validation results
4. See upcoming execution times
5. Check DST impact analysis

### Visual Builder

1. Navigate to the Builder tab
2. Select frequency (Daily, Weekly, Monthly, Yearly, or Advanced)
3. Choose execution times
4. Set constraints (days, dates)
5. Copy the generated cron expression

## 🏗️ Project Structure

```
Cronify/
├── src/
│   ├── core/
│   │   ├── parser.js          # Cron expression parser
│   │   ├── validator.js       # Unix cron validator
│   │   └── timeline.js        # Execution timeline generator
│   ├── ui/
│   │   ├── debugger.js        # Debugger UI logic
│   │   └── builder.js         # Visual builder logic
│   ├── utils/
│   │   └── format.js          # Formatting utilities
│   ├── styles/
│   │   └── index.css          # Global styles
│   └── app.js                 # Main application entry
├── index.html                 # Main HTML file
├── vite.config.js             # Vite configuration
└── package.json               # Dependencies and scripts
```

## � Deployment

### Easy Setup (Recommended)

Run the automated setup script:

```powershell
# Run the setup script
.\setup-github.ps1
```

This will:
- Initialize git repository
- Update configuration files
- Guide you through GitHub setup

### Manual Deployment to GitHub Pages

1. **Create a GitHub repository** named `Cronify`

2. **Initialize Git and push**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/Cronify.git
   git push -u origin main
   ```

3. **Deploy to GitHub Pages**
   ```bash
   npm run deploy
   ```

4. **Configure GitHub Pages**
   - Go to repository Settings > Pages
   - Set source to `gh-pages` branch
   - Save and wait for deployment

Your site will be live at: `https://YOUR_USERNAME.github.io/Cronify/`

### Alternative: GitHub Actions (Automatic Deployment)

The project includes a GitHub Actions workflow that automatically deploys on every push to main:

1. Go to repository Settings > Pages
2. Set source to "GitHub Actions"
3. Push to main branch - automatic deployment!

### Other Platforms

#### Netlify
- Connect your repository
- Build command: `npm run build`
- Publish directory: `dist`

#### Vercel
- Import your repository
- Build command: `npm run build`
- Output directory: `dist`

## 🛠️ Development

### Making Changes

1. Edit source files in `src/` or `index.html`
2. Changes will auto-reload in dev mode
3. Build for production: `npm run build`
4. Deploy: `npm run deploy`

### Available Scripts

```bash
npm run dev         # Start development server
npm run build       # Build for production
npm run preview     # Preview production build
npm test            # Run tests
npm run deploy      # Build and deploy to GitHub Pages
```

## 🧪 Testing

Run the test suite:

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Test thoroughly (`npm test`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **cronstrue**: Human-readable cron descriptions
- **cron-parser**: JavaScript cron parser and validator
- **Vite**: Next generation frontend tooling

## 📚 Resources

- [GitHub Pages Deployment Guide](./DEPLOYMENT_GUIDE.md) - Detailed deployment instructions
- [Unix Cron Format](https://man7.org/linux/man-pages/man5/crontab.5.html) - Official cron documentation

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

**Made with ❤️ for developers who love automation**
