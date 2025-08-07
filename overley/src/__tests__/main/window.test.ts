import { BrowserWindow, screen, shell } from 'electron';
import { WindowManager } from '../../main/window';

// Mock the required modules
jest.mock('electron');

describe('WindowManager', () => {
  let windowManager: WindowManager;
  let mockBrowserWindow: jest.Mocked<typeof BrowserWindow>;
  
  beforeEach(() => {
    jest.clearAllMocks();
    windowManager = new WindowManager();
    mockBrowserWindow = BrowserWindow as unknown as jest.Mocked<typeof BrowserWindow>;
  });

  describe('createWindow', () => {
    it('creates a new BrowserWindow with correct settings', () => {
      const window = windowManager.createWindow();
      
      // Verify BrowserWindow was created with the right options
      expect(BrowserWindow).toHaveBeenCalledWith(
        expect.objectContaining({
          alwaysOnTop: true,
          transparent: true,
          frame: false,
          roundedCorners: false,
          hasShadow: false,
          fullscreenable: false,
          minimizable: false,
          resizable: false,
          hiddenInMissionControl: true,
          skipTaskbar: true,
          webPreferences: expect.objectContaining({
            sandbox: false,
            contextIsolation: true,
            nodeIntegration: false,
            devTools: true
          })
        })
      );
      
      // Verify the window is returned
      expect(window).toBeDefined();
    });
    
    it('returns existing window if window exists and is not destroyed', () => {
      // Create a window first
      const firstWindow = windowManager.createWindow();
      
      // Call createWindow again
      const secondWindow = windowManager.createWindow();
      
      // Should return the same window instance and not create a new one
      expect(secondWindow).toBe(firstWindow);
      expect(BrowserWindow).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('setIgnoreMouseEvents', () => {
    it('calls setIgnoreMouseEvents on the window', () => {
      const window = windowManager.createWindow();
      const mockSetIgnoreMouseEvents = jest.fn();
      
      // Mock the window's setIgnoreMouseEvents method
      Object.defineProperty(window, 'setIgnoreMouseEvents', {
        value: mockSetIgnoreMouseEvents
      });
      
      windowManager.setIgnoreMouseEvents(true);
      
      expect(mockSetIgnoreMouseEvents).toHaveBeenCalledWith(true, { forward: true });
    });
    
    it('does not throw if window is destroyed', () => {
      const window = windowManager.createWindow();
      
      // Mock the window's isDestroyed method to return true
      Object.defineProperty(window, 'isDestroyed', {
        value: jest.fn().mockReturnValue(true)
      });
      
      expect(() => {
        windowManager.setIgnoreMouseEvents(true);
      }).not.toThrow();
    });
  });
  
  describe('moveToPrimaryDisplay', () => {
    it('positions window correctly on primary display', () => {
      const window = windowManager.createWindow();
      const mockSetPosition = jest.fn();
      const mockSetSize = jest.fn();
      
      // Mock the methods
      Object.defineProperty(window, 'setPosition', { value: mockSetPosition });
      Object.defineProperty(window, 'setSize', { value: mockSetSize });
      
      // Mock the primary display
      const mockDisplay = {
        workArea: { x: 100, y: 200, width: 1920, height: 1080 }
      };
      (screen.getPrimaryDisplay as jest.Mock).mockReturnValue(mockDisplay);
      
      windowManager.moveToPrimaryDisplay();
      
      expect(screen.getPrimaryDisplay).toHaveBeenCalled();
      expect(mockSetPosition).toHaveBeenCalledWith(100, 200);
      expect(mockSetSize).toHaveBeenCalledWith(1920, 1080);
    });
  });
  
  describe('sendToRenderer', () => {
    it('sends message to renderer process', () => {
      const window = windowManager.createWindow();
      const mockSend = jest.fn();
      
      // Mock the webContents.send method
      Object.defineProperty(window.webContents, 'send', { value: mockSend });
      
      const channel = 'test-channel';
      const data = { foo: 'bar' };
      windowManager.sendToRenderer(channel, data);
      
      expect(mockSend).toHaveBeenCalledWith(channel, data);
    });
    
    it('does not throw if window is destroyed', () => {
      const window = windowManager.createWindow();
      
      // Mock the window's isDestroyed method to return true
      Object.defineProperty(window, 'isDestroyed', {
        value: jest.fn().mockReturnValue(true)
      });
      
      expect(() => {
        windowManager.sendToRenderer('channel', {});
      }).not.toThrow();
    });
  });
  
  describe('reload', () => {
    it('reloads webContents', () => {
      const window = windowManager.createWindow();
      const mockReload = jest.fn();
      
      // Mock the webContents.reload method
      Object.defineProperty(window.webContents, 'reload', { value: mockReload });
      
      windowManager.reload();
      
      expect(mockReload).toHaveBeenCalled();
    });
  });
  
  describe('isDestroyed', () => {
    it('returns true when window is null', () => {
      // Set window to null
      Object.defineProperty(windowManager, 'window', {
        value: null,
        writable: true
      });
      
      expect(windowManager.isDestroyed()).toBe(true);
    });
    
    it('returns true when window is destroyed', () => {
      const window = windowManager.createWindow();
      
      // Mock the window's isDestroyed method to return true
      Object.defineProperty(window, 'isDestroyed', {
        value: jest.fn().mockReturnValue(true)
      });
      
      expect(windowManager.isDestroyed()).toBe(true);
    });
    
    it('returns false when window exists and is not destroyed', () => {
      const window = windowManager.createWindow();
      
      // Mock the window's isDestroyed method to return false
      Object.defineProperty(window, 'isDestroyed', {
        value: jest.fn().mockReturnValue(false)
      });
      
      expect(windowManager.isDestroyed()).toBe(false);
    });
  });
});
