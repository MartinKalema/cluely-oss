import { globalShortcut, ipcMain, BrowserWindow } from 'electron';
import { setupShortcutHandlers } from '../../main/shortcuts';

// Mock the required modules
jest.mock('electron');

describe('Shortcuts Module', () => {
  let mockWindow: jest.Mocked<BrowserWindow>;
  let mockWebContents: any;
  let mockSend: jest.Mock;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup mocks
    mockSend = jest.fn();
    mockWebContents = { send: mockSend };
    mockWindow = {
      webContents: mockWebContents
    } as unknown as jest.Mocked<BrowserWindow>;

    // Reset ipcMain listeners
    (ipcMain as any)._events = {};
  });

  describe('setupShortcutHandlers', () => {
    it('sets up IPC listeners for shortcut registration', () => {
      const ipcSpy = jest.spyOn(ipcMain, 'on');
      
      setupShortcutHandlers(mockWindow);
      
      // Verify IPC handlers are registered
      expect(ipcSpy).toHaveBeenCalledWith('register-global-shortcut', expect.any(Function));
      expect(ipcSpy).toHaveBeenCalledWith('unregister-global-shortcut', expect.any(Function));
    });
  });

  describe('register-global-shortcut handler', () => {
    it('registers a global shortcut when requested', () => {
      // Mock successful shortcut registration
      (globalShortcut.register as jest.Mock).mockReturnValue(true);
      
      setupShortcutHandlers(mockWindow);
      
      // Trigger the shortcut registration event
      const accelerator = 'CommandOrControl+F';
      (ipcMain as any).emit('register-global-shortcut', null, { accelerator });
      
      // Verify globalShortcut.register was called with correct parameters
      expect(globalShortcut.register).toHaveBeenCalledWith(accelerator, expect.any(Function));
    });
    
    it('logs error when shortcut registration fails', () => {
      // Mock failed shortcut registration
      (globalShortcut.register as jest.Mock).mockReturnValue(false);
      
      // Spy on console.error
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      setupShortcutHandlers(mockWindow);
      
      // Trigger the shortcut registration event
      const accelerator = 'CommandOrControl+F';
      (ipcMain as any).emit('register-global-shortcut', null, { accelerator });
      
      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining(accelerator));
      
      // Restore console.error
      consoleErrorSpy.mockRestore();
    });
    
    it('triggers callback and sends to renderer when shortcut is used', () => {
      // Mock successful shortcut registration and capture the callback
      let registeredCallback: (() => void) | null = null;
      (globalShortcut.register as jest.Mock).mockImplementation((accelerator: string, callback: () => void) => {
        registeredCallback = callback;
        return true;
      });
      
      setupShortcutHandlers(mockWindow);
      
      // Trigger the shortcut registration event
      const accelerator = 'CommandOrControl+F';
      (ipcMain as any).emit('register-global-shortcut', null, { accelerator });
      
      // Now simulate the shortcut being triggered
      expect(registeredCallback).not.toBeNull();
      // We've already checked that it's not null
      // TypeScript needs the non-null assertion to understand this
      registeredCallback!();
      
      // Verify message was sent to renderer
      expect(mockWebContents.send).toHaveBeenCalledWith(
        'global-shortcut-triggered',
        { accelerator }
      );
    });
  });

  describe('unregister-global-shortcut handler', () => {
    it('unregisters a global shortcut when requested', () => {
      setupShortcutHandlers(mockWindow);
      
      // Trigger the shortcut unregistration event
      const accelerator = 'CommandOrControl+F';
      (ipcMain as any).emit('unregister-global-shortcut', null, { accelerator });
      
      // Verify globalShortcut.unregister was called
      expect(globalShortcut.unregister).toHaveBeenCalledWith(accelerator);
    });
  });

  describe('cleanup', () => {
    it('unregisters all shortcuts on process exit', () => {
      setupShortcutHandlers(mockWindow);
      
      // Get the exit listener
      const listeners = process.listeners('exit');
      const exitListener = listeners[listeners.length - 1] as (code?: number) => void;
      
      // Trigger the exit event
      exitListener(0);
      
      // Verify globalShortcut.unregisterAll was called
      expect(globalShortcut.unregisterAll).toHaveBeenCalled();
    });
  });
});
