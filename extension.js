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

// color = symbolic mask tint (matches the icon's intended lamp color)
// bg/alpha = background tint behind the icon, low -> high intensity
const LEVEL_TINTS = {
  'icon1-symbolic.svg': { color: '#c9a227', bg: [255, 214, 92], alpha: 0.20 },
  'icon2-symbolic.svg': { color: '#e8b923', bg: [255, 196, 46], alpha: 0.40 },
  'icon3-symbolic.svg': { color: '#ffb800', bg: [255, 170, 0], alpha: 0.60 },
  'icon4-symbolic.svg': { color: '#ffe066', bg: [255, 90, 0], alpha: 0.85 },
};

const BIN_SIZE = 64; // px — must be square for a true circle

class MyPanelButton extends PanelMenu.Button {
  static {
    GObject.registerClass(this);
  }

  constructor(extensionPath) {
    super(0.0, 'MyPanelButton');

    this._extensionPath = extensionPath;

    this._icon = new St.Icon({
      icon_name: 'system-run-symbolic',
      icon_size: 64,
      style_class: 'system-status-icon',
    });

    // Fixed, equal width/height is required for border-radius to
    // produce a circle rather than a rounded rectangle.
    this._iconBin = new St.Bin({
      child: this._icon,
      style_class: 'lamp-icon-bin',
      width: BIN_SIZE,
      height: BIN_SIZE,
      x_align: Clutter.ActorAlign.CENTER,
      y_align: Clutter.ActorAlign.CENTER,
      style: `border-radius: ${BIN_SIZE / 2}px; background-color: transparent;`,
    });
    this.add_child(this._iconBin);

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
    this._applyTint(filename);
  }

  // `color` sets the symbolic mask tint (this is what actually
  // determines the icon's visible color under system-status-icon).
  // background-color is separate — it tints the circle behind it
  // and is unaffected by symbolic masking either way.
  _applyTint(filename) {
    const tint = LEVEL_TINTS[filename];
    const radius = `${BIN_SIZE / 2}px`;

    if (!tint) {
      this._iconBin.set_style(`border-radius: ${radius}; background-color: transparent;`);
      this._icon.set_style('color: inherit;');
      return;
    }

    const [r, g, b] = tint.bg;
    const rgba = `rgba(${r}, ${g}, ${b}, ${tint.alpha})`;
    this._iconBin.set_style(`border-radius: ${radius}; background-color: ${rgba};`);
    this._icon.set_style(`color: ${tint.color};`);
  }

  _resetIcon() {
    this._icon.icon_name = 'system-run-symbolic';
    this._icon.set_style('color: inherit;');
    this._iconBin.set_style(`border-radius: ${BIN_SIZE / 2}px; background-color: transparent;`);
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