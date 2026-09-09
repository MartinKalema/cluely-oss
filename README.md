# Overley

Overley is an AI-powered code analysis and assistant tool that helps developers understand, document, and enhance their codebase through visual analysis and intelligent insights.

## Features

- **Code Screenshot Analysis**: Instantly analyze code snippets through screenshots
- **AI-Powered Insights**: Get intelligent explanations, suggestions, and documentation
- **Follow-up Questions**: Ask questions about the analyzed code for deeper understanding
- **Keyboard Shortcuts**: Seamless workflow integration with customizable keyboard shortcuts
- **Beautiful UI**: Modern, clean interface with dark mode support

## Installation

### Prerequisites

- Node.js 24 (selected by `.nvmrc`)
- npm or yarn
- OpenAI API key

### Setup

1. Clone the repository
   ```bash
   git clone https://github.com/overleyai/overley.git
   cd overley
   ```

2. Install dependencies
   ```bash
   nvm install
   nvm use
   npm install
   ```
   If you do not use nvm, install Node.js 24 before running npm. The current
   Electron Forge dependencies can exit before producing an app on Node.js 26.

3. Create a `.env` file in the root directory with your OpenAI API key
   ```
   VITE_OPENAI_API_KEY=your_api_key_here
   ```

4. Start the development server
   ```bash
   npm start
   ```

### Building for Production

To create a production build:
```bash
npm run make
```

## Usage

### Taking a Screenshot

1. Position your code on screen
2. Use the keyboard shortcut `Ctrl+Alt+J` (Windows/Linux) or `Cmd+Option+J` (Mac)
3. Select the area containing your code
4. Wait for the AI analysis to complete

### Working with Results

- **View Analysis**: Read the AI-generated explanation and documentation
- **Ask Follow-up Questions**: Type your question in the input box and press Enter
- **Copy to Clipboard**: Use the copy button next to each section to copy the content
- **Navigate Analysis**: Use keyboard shortcuts to navigate through longer analyses

## Keyboard Shortcuts

- **Take Screenshot**: `Ctrl+Alt+J` / `Cmd+Option+J`
- **Show/Hide App**: `Ctrl+Alt+K` / `Cmd+Option+K`
- **Scroll Up**: `Ctrl+Up` / `Cmd+Up`
- **Scroll Down**: `Ctrl+Down` / `Cmd+Down`
- **Previous Section**: `Ctrl+Left` / `Cmd+Left`
- **Next Section**: `Ctrl+Right` / `Cmd+Right`
- **Previous Answer**: `Ctrl+Alt+Up` / `Cmd+Option+Up`
- **Next Answer**: `Ctrl+Alt+Down` / `Cmd+Option+Down`

## Demo
Download the demo video [here](demo.mp4).

## Technology Stack

- Electron
- React
- TypeScript
- OpenAI API
- Tailwind CSS
- Vite
- Jest

## Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add some amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- OpenAI for providing the API that powers the analysis
- Electron community for enabling cross-platform desktop app development
- React ecosystem for the UI components

## Support

If you encounter any issues or have questions, please file an issue on the GitHub repository.
