// Mock for react-markdown
const React = require('react');

// Simple markdown renderer for tests
const ReactMarkdown = ({ children, ...props }) => {
  // Process the markdown content for basic tests
  const processContent = (content) => {
    if (!content) return null;
    
    // Convert markdown to simulated HTML structure
    const lines = content.split('\n').filter(line => line.trim());
    return lines.map((line, i) => {
      // Heading level 1
      if (line.startsWith('# ')) {
        return React.createElement('h1', { key: i }, line.slice(2));
      }
      // Heading level 2
      else if (line.startsWith('## ')) {
        return React.createElement('h2', { key: i }, line.slice(3));
      }
      // Code block
      else if (line.startsWith('```')) {
        // Extract code content between triple backticks
        const codeStart = content.indexOf('```');
        const codeEnd = content.indexOf('```', codeStart + 3);
        if (codeStart >= 0 && codeEnd > codeStart) {
          const codeLines = content.substring(codeStart + 3, codeEnd).split('\n');
          // Skip the first line which might be the language
          const code = codeLines.slice(1).join('\n');
          const pre = React.createElement('pre', { key: i }, 
            React.createElement('code', {}, code)
          );
          // Add a copy button for tests
          return React.createElement('div', { key: i, className: 'code-block' }, [
            pre,
            React.createElement('button', { key: 'copy', 'aria-label': 'Copy code', className: 'copy-button' }, 'Copy')
          ]);
        }
        return null;
      }
      // List items
      else if (line.startsWith('* ')) {
        return React.createElement('li', { key: i }, line.slice(2));
      }
      // Regular paragraph
      else {
        return React.createElement('p', { key: i }, line);
      }
    });
  };

  return React.createElement('div', {
    'data-testid': 'mock-markdown',
    className: props.className || ''
  }, processContent(children));
};

module.exports = ReactMarkdown;
// For default import compatibility
module.exports.default = ReactMarkdown;
