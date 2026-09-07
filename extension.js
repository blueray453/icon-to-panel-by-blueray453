import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {
  initLogging,
  createLogger,
} from './logger.js';

const journal = createLogger(import.meta.url);

class MyPanelButton extends PanelMenu.Button {
  static {
    GObject.registerClass(this);
  }

  constructor(extensionPath) {
    super(0.0, 'MyPanelButton');

    this._extensionPath = extensionPath;

    // Create an icon (default)
    this._icon = new St.Icon({
      icon_name: 'system-run-symbolic',
      style_class: 'system-status-icon',
    });
    this.add_child(this._icon);

    this.connect('button-press-event', (actor, event) => {
      let button = event.get_button();
      if (button === Clutter.BUTTON_PRIMARY) {
        journal(`Left click detected!`);
        this.menu.removeAll();

        let item1 = new PopupMenu.PopupMenuItem('Left Menu Item 1');
        let item2 = new PopupMenu.PopupMenuItem('Left Menu Item 2');

        item1.connect('activate', () => {
          journal('Left Menu Item 1 clicked!');
          this._setIconFromFile('icon1-symbolic.svg');
        });
        item2.connect('activate', () => {
          journal('Left Menu Item 2 clicked!');
          this._setIconFromFile('icon2-symbolic.svg');
        });

        this.menu.addMenuItem(item1);
        this.menu.addMenuItem(item2);
        this.menu.open(true);
      } else if (button === Clutter.BUTTON_SECONDARY) {
        journal(`Right click detected!`);
        this.menu.removeAll();

        let item1 = new PopupMenu.PopupMenuItem('Right Menu Item 1');
        let item2 = new PopupMenu.PopupMenuItem('Right Menu Item 2');

        item1.connect('activate', () => {
          journal('Right Menu Item 1 clicked!');
          this._setIconFromFile('icon3-symbolic.svg');
        });
        item2.connect('activate', () => {
          journal('Right Menu Item 2 clicked!');
          this._setIconFromFile('icon4-symbolic.svg');
        });

        this.menu.addMenuItem(item1);
        this.menu.addMenuItem(item2);
        this.menu.open(true);
      }
      return Clutter.EVENT_STOP;
    });
  }

  // filename should live in <extension>/icons/<filename>
  _setIconFromFile(filename) {
    const iconPath = GLib.build_filenamev([this._extensionPath, 'icons', filename]);
    const file = Gio.File.new_for_path(iconPath);

    if (!file.query_exists(null)) {
      journal(`Icon file not found: ${iconPath}`);
      return;
    }

    this._icon.gicon = new Gio.FileIcon({ file });
  }

  // optional: reset back to the default theme icon
  _resetIcon() {
    this._icon.icon_name = 'system-run-symbolic';
  }
}

export default class MyExtension extends Extension {
  constructor(metadata) {
    super(metadata);
  }

  enable() {
    initLogging(this.uuid, 'both', false);
    journal(`Enabled`);
    this.myButton = new MyPanelButton(this.path);
    Main.panel.addToStatusArea('my-button', this.myButton);
  }

  disable() {
    if (this.myButton) {
      this.myButton.destroy();
      this.myButton = null;
    }
  }
}