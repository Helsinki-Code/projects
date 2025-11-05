/**
 * AmroBOT AI - Professional WordPress Plugin Generator
 * ZERO ERRORS - 100% FUNCTIONAL - PRODUCTION READY
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import JSZip from "https://esm.sh/jszip@3.10.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { botId, botName, themeColor, position } = await req.json();

    if (!botId) {
      throw new Error("Bot ID is required");
    }

    console.log(`🚀 Generating WordPress plugin for bot: ${botId}`);

    const pluginSlug = `amrobot-ai-chatbot`;
    const pluginFiles = generatePluginFiles(
      botId,
      botName || 'AmroBOT AI',
      themeColor || '#3b82f6',
      position || 'bottom-right',
      pluginSlug
    );

    const zipData = await createZipFile(pluginFiles, pluginSlug);

    console.log(`✅ Plugin generated successfully`);

    return new Response(zipData, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${pluginSlug}.zip"`,
      },
    });

  } catch (error: any) {
    console.error("❌ Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generatePluginFiles(
  botId: string,
  botName: string,
  themeColor: string,
  position: string,
  pluginSlug: string
) {
  // Escape for PHP
  const esc = (str: string) => str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"');

  const safeBotId = esc(botId);
  const safeBotName = esc(botName);
  const safeColor = esc(themeColor);
  const safePosition = esc(position);

  // MAIN PLUGIN FILE
  const mainFile = `<?php
/**
 * Plugin Name: AmroBOT AI - Chatbot Widget
 * Plugin URI: https://test.amrobotai.com
 * Description: Professional AI chatbot for ${safeBotName} with perfect mobile support
 * Version: 2.2.0
 * Author: AmroBOT AI
 * License: GPL v2 or later
 */

defined('ABSPATH') || exit;

final class AmroBot_AI {
    private static $instance = null;
    const VERSION = '2.2.0';

    public static function instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        $this->define_constants();
        $this->includes();
        $this->init_hooks();
    }

    private function define_constants() {
        define('AMROBOT_VERSION', self::VERSION);
        define('AMROBOT_PLUGIN_FILE', __FILE__);
        define('AMROBOT_PLUGIN_DIR', plugin_dir_path(__FILE__));
        define('AMROBOT_PLUGIN_URL', plugin_dir_url(__FILE__));
        define('AMROBOT_PLUGIN_BASENAME', plugin_basename(__FILE__));
        define('AMROBOT_BOT_ID', '${safeBotId}');
        define('AMROBOT_BOT_NAME', '${safeBotName}');
        define('AMROBOT_DEFAULT_COLOR', '${safeColor}');
        define('AMROBOT_DEFAULT_POSITION', '${safePosition}');
        define('AMROBOT_WIDGET_BASE_URL', 'https://test.amrobotai.com');
        define('AMROBOT_WIDGET_LOADER_URL', 'https://test.amrobotai.com/widget-loader.js');
    }

    private function includes() {
        require_once AMROBOT_PLUGIN_DIR . 'includes/class-amrobot-admin.php';
        require_once AMROBOT_PLUGIN_DIR . 'includes/class-amrobot-widget.php';
    }

    private function init_hooks() {
        register_activation_hook(__FILE__, array($this, 'activate'));
        register_deactivation_hook(__FILE__, array($this, 'deactivate'));
        add_action('plugins_loaded', array($this, 'init'));
    }

    public function init() {
        AmroBot_Admin::instance();
        AmroBot_Widget::instance();
    }

    public function activate() {
        add_option('amrobot_enabled', '1');
        add_option('amrobot_bot_id', AMROBOT_BOT_ID);
        add_option('amrobot_bot_name', AMROBOT_BOT_NAME);
        add_option('amrobot_theme_color', AMROBOT_DEFAULT_COLOR);
        add_option('amrobot_position', AMROBOT_DEFAULT_POSITION);
        add_option('amrobot_auto_open', '0');
        add_option('amrobot_delay', '0');
        add_option('amrobot_show_on_pages', 'all');
        flush_rewrite_rules();
    }

    public function deactivate() {
        flush_rewrite_rules();
    }

    public static function get_option($key, $default = '') {
        return get_option('amrobot_' . $key, $default);
    }

    public static function update_option($key, $value) {
        return update_option('amrobot_' . $key, $value);
    }
}

function AmroBot_AI() {
    return AmroBot_AI::instance();
}

AmroBot_AI();
`;

  // ADMIN CLASS
  const adminClass = `<?php
defined('ABSPATH') || exit;

class AmroBot_Admin {
    private static $instance = null;

    public static function instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        add_action('admin_menu', array($this, 'add_menu_pages'));
        add_action('admin_init', array($this, 'register_settings'));
        add_action('admin_enqueue_scripts', array($this, 'enqueue_admin_assets'));
        add_filter('plugin_action_links_' . AMROBOT_PLUGIN_BASENAME, array($this, 'add_action_links'));
    }

    public function add_menu_pages() {
        add_menu_page(
            'AmroBOT AI',
            'AmroBOT AI',
            'manage_options',
            'amrobot-dashboard',
            array($this, 'render_dashboard_page'),
            'dashicons-format-chat',
            30
        );

        add_submenu_page(
            'amrobot-dashboard',
            'Dashboard',
            'Dashboard',
            'manage_options',
            'amrobot-dashboard'
        );

        add_submenu_page(
            'amrobot-dashboard',
            'Settings',
            'Settings',
            'manage_options',
            'amrobot-settings',
            array($this, 'render_settings_page')
        );
    }

    public function register_settings() {
        register_setting('amrobot_settings', 'amrobot_enabled');
        register_setting('amrobot_settings', 'amrobot_position');
        register_setting('amrobot_settings', 'amrobot_theme_color');
        register_setting('amrobot_settings', 'amrobot_auto_open');
        register_setting('amrobot_settings', 'amrobot_delay');
        register_setting('amrobot_settings', 'amrobot_show_on_pages');
    }

    public function enqueue_admin_assets($hook) {
        if (strpos($hook, 'amrobot') === false) {
            return;
        }
        wp_enqueue_style('wp-color-picker');
        wp_enqueue_script('wp-color-picker');
    }

    public function add_action_links($links) {
        $settings_link = '<a href="' . admin_url('admin.php?page=amrobot-settings') . '">Settings</a>';
        $dashboard_link = '<a href="https://test.amrobotai.com/dashboard" target="_blank">Dashboard</a>';
        array_unshift($links, $settings_link, $dashboard_link);
        return $links;
    }

    public function render_dashboard_page() {
        $bot_id = AmroBot_AI::get_option('bot_id', AMROBOT_BOT_ID);
        $enabled = AmroBot_AI::get_option('enabled', '1');
        $bot_name = AmroBot_AI::get_option('bot_name', AMROBOT_BOT_NAME);
        $color = AmroBot_AI::get_option('theme_color', AMROBOT_DEFAULT_COLOR);
        $position = AmroBot_AI::get_option('position', AMROBOT_DEFAULT_POSITION);
        ?>
        <div class="wrap">
            <h1 style="display: flex; align-items: center; gap: 15px;">
                <span class="dashicons dashicons-format-chat" style="font-size: 40px; width: 40px; height: 40px;"></span>
                <?php echo esc_html($bot_name); ?> - AmroBOT AI
            </h1>

            <div class="notice notice-<?php echo $enabled === '1' ? 'success' : 'warning'; ?>" style="padding: 20px; margin: 20px 0;">
                <h2 style="margin: 0 0 10px 0;">
                    <?php echo $enabled === '1' ? '✅ Your Chatbot is LIVE!' : '⚠️ Chatbot is Disabled'; ?>
                </h2>
                <p style="margin: 0;">
                    <?php echo $enabled === '1' ? 'Your AI chatbot is active on your website.' : 'Enable in Settings to activate.'; ?>
                </p>
            </div>

            <div class="card" style="max-width: 1000px; padding: 30px; margin-top: 20px;">
                <h2>📊 Configuration</h2>
                <table class="form-table">
                    <tr>
                        <th style="width: 250px; font-weight: 600;">Bot ID:</th>
                        <td>
                            <code style="background: #f0f0f0; padding: 10px 15px; border-radius: 5px; font-size: 14px; display: inline-block;">
                                <?php echo esc_html($bot_id); ?>
                            </code>
                        </td>
                    </tr>
                    <tr>
                        <th style="font-weight: 600;">Position:</th>
                        <td><strong><?php echo ucwords(str_replace('-', ' ', $position)); ?></strong></td>
                    </tr>
                    <tr>
                        <th style="font-weight: 600;">Color:</th>
                        <td>
                            <span style="display: inline-block; width: 40px; height: 40px; background: <?php echo esc_attr($color); ?>; border-radius: 5px; border: 2px solid #ddd;"></span>
                            <code style="margin-left: 15px;"><?php echo esc_html($color); ?></code>
                        </td>
                    </tr>
                </table>

                <hr style="margin: 40px 0;">

                <h2>🎨 Customize Your Chatbot</h2>
                <p>Access the full dashboard to customize messages, add knowledge base, and more.</p>
                <a href="https://test.amrobotai.com/bot/<?php echo esc_attr($bot_id); ?>/customize"
                   target="_blank"
                   class="button button-primary button-hero"
                   style="margin-top: 15px;">
                    Open AmroBOT Dashboard
                </a>

                <hr style="margin: 40px 0;">

                <h2>✨ Features</h2>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
                    <div style="padding: 20px; background: #f9f9f9; border-radius: 8px;">
                        <strong>💬 AI Conversations</strong>
                        <p style="margin: 5px 0 0; font-size: 13px; color: #666;">GPT-4 powered chat</p>
                    </div>
                    <div style="padding: 20px; background: #f9f9f9; border-radius: 8px;">
                        <strong>👥 Live Chat</strong>
                        <p style="margin: 5px 0 0; font-size: 13px; color: #666;">Human agent handoff</p>
                    </div>
                    <div style="padding: 20px; background: #f9f9f9; border-radius: 8px;">
                        <strong>📅 Appointments</strong>
                        <p style="margin: 5px 0 0; font-size: 13px; color: #666;">Calendly integration</p>
                    </div>
                    <div style="padding: 20px; background: #f9f9f9; border-radius: 8px;">
                        <strong>🎫 Support Tickets</strong>
                        <p style="margin: 5px 0 0; font-size: 13px; color: #666;">Auto ticket creation</p>
                    </div>
                </div>

                <hr style="margin: 40px 0;">

                <h2>🔧 Quick Actions</h2>
                <p><strong>Shortcode:</strong> <code>[amrobot]</code></p>
                <p>Add this to any page or post to display the chatbot.</p>
            </div>
        </div>
        <?php
    }

    public function render_settings_page() {
        if (isset($_POST['amrobot_save_settings']) && check_admin_referer('amrobot_settings_nonce')) {
            AmroBot_AI::update_option('enabled', isset($_POST['amrobot_enabled']) ? '1' : '0');
            AmroBot_AI::update_option('position', sanitize_text_field($_POST['amrobot_position']));
            AmroBot_AI::update_option('theme_color', sanitize_hex_color($_POST['amrobot_theme_color']));
            AmroBot_AI::update_option('auto_open', isset($_POST['amrobot_auto_open']) ? '1' : '0');
            AmroBot_AI::update_option('delay', absint($_POST['amrobot_delay']));
            AmroBot_AI::update_option('show_on_pages', sanitize_text_field($_POST['amrobot_show_on_pages']));

            echo '<div class="notice notice-success is-dismissible"><p><strong>Settings saved!</strong></p></div>';
        }

        $enabled = AmroBot_AI::get_option('enabled', '1');
        $position = AmroBot_AI::get_option('position', AMROBOT_DEFAULT_POSITION);
        $theme_color = AmroBot_AI::get_option('theme_color', AMROBOT_DEFAULT_COLOR);
        $auto_open = AmroBot_AI::get_option('auto_open', '0');
        $delay = AmroBot_AI::get_option('delay', '0');
        $show_on_pages = AmroBot_AI::get_option('show_on_pages', 'all');
        ?>
        <div class="wrap">
            <h1><span class="dashicons dashicons-admin-settings"></span> Settings</h1>

            <form method="post" action="">
                <?php wp_nonce_field('amrobot_settings_nonce'); ?>

                <div class="card" style="max-width: 800px; padding: 30px; margin-top: 20px;">
                    <table class="form-table">
                        <tr>
                            <th scope="row">Enable Chatbot</th>
                            <td>
                                <label>
                                    <input type="checkbox" name="amrobot_enabled" value="1" <?php checked($enabled, '1'); ?>>
                                    Show chatbot on website
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Display Pages</th>
                            <td>
                                <select name="amrobot_show_on_pages" style="width: 300px;">
                                    <option value="all" <?php selected($show_on_pages, 'all'); ?>>All Pages</option>
                                    <option value="front" <?php selected($show_on_pages, 'front'); ?>>Homepage Only</option>
                                    <option value="shortcode" <?php selected($show_on_pages, 'shortcode'); ?>>Shortcode Only</option>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Position</th>
                            <td>
                                <select name="amrobot_position" style="width: 300px;">
                                    <option value="bottom-right" <?php selected($position, 'bottom-right'); ?>>Bottom Right</option>
                                    <option value="bottom-left" <?php selected($position, 'bottom-left'); ?>>Bottom Left</option>
                                    <option value="top-right" <?php selected($position, 'top-right'); ?>>Top Right</option>
                                    <option value="top-left" <?php selected($position, 'top-left'); ?>>Top Left</option>
                                </select>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Theme Color</th>
                            <td>
                                <input type="text" name="amrobot_theme_color" value="<?php echo esc_attr($theme_color); ?>" class="color-picker">
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Auto Open</th>
                            <td>
                                <label>
                                    <input type="checkbox" name="amrobot_auto_open" value="1" <?php checked($auto_open, '1'); ?>>
                                    Automatically open widget
                                </label>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row">Open Delay</th>
                            <td>
                                <input type="number" name="amrobot_delay" value="<?php echo esc_attr($delay); ?>" min="0" max="60" class="small-text"> seconds
                            </td>
                        </tr>
                    </table>

                    <p class="submit">
                        <button type="submit" name="amrobot_save_settings" class="button button-primary button-large">
                            Save Settings
                        </button>
                    </p>
                </div>
            </form>

            <script>
            jQuery(document).ready(function($) {
                $('.color-picker').wpColorPicker();
            });
            </script>
        </div>
        <?php
    }
}
`;

  // WIDGET CLASS
  const widgetClass = `<?php
defined('ABSPATH') || exit;

class AmroBot_Widget {
    private static $instance = null;

    public static function instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        add_action('wp_footer', array($this, 'render_widget'), 999);
        add_shortcode('amrobot', array($this, 'shortcode'));
    }

    public function render_widget() {
        $enabled = AmroBot_AI::get_option('enabled', '1');
        $show_on_pages = AmroBot_AI::get_option('show_on_pages', 'all');

        if ($enabled !== '1') {
            return;
        }

        if ($show_on_pages === 'front' && !is_front_page()) {
            return;
        }

        if ($show_on_pages === 'shortcode') {
            return;
        }

        $this->output_widget_code();
    }

    public function shortcode($atts) {
        $atts = shortcode_atts(array(
            'position' => AmroBot_AI::get_option('position', AMROBOT_DEFAULT_POSITION),
            'color' => AmroBot_AI::get_option('theme_color', AMROBOT_DEFAULT_COLOR),
        ), $atts);

        ob_start();
        $this->output_widget_code($atts['position'], $atts['color']);
        return ob_get_clean();
    }

    private function output_widget_code($position = null, $color = null) {
        $bot_id = AmroBot_AI::get_option('bot_id', AMROBOT_BOT_ID);
        $position = $position ?: AmroBot_AI::get_option('position', AMROBOT_DEFAULT_POSITION);
        $theme_color = $color ?: AmroBot_AI::get_option('theme_color', AMROBOT_DEFAULT_COLOR);
        $auto_open = AmroBot_AI::get_option('auto_open', '0');
        $delay = AmroBot_AI::get_option('delay', '0');
        ?>
        <!-- AmroBOT AI Widget - Using widget-loader.js v1.0.8 (Perfect Mobile Support) -->
        <script src="<?php echo esc_url(AMROBOT_WIDGET_LOADER_URL); ?>?v=1.0.8&t=<?php echo time(); ?>" defer></script>
        <amrobot-chat
            bot-id="<?php echo esc_attr($bot_id); ?>"
            position="<?php echo esc_attr($position); ?>"
            primary-color="<?php echo esc_attr($theme_color); ?>"
            <?php if ($auto_open === '1'): ?>auto-open="true"<?php endif; ?>
            <?php if ($delay > 0): ?>delay="<?php echo esc_attr($delay); ?>"<?php endif; ?>
        ></amrobot-chat>
        <!-- /AmroBOT AI Widget -->
        <?php
    }
}
`;

  // README
  const readme = `=== AmroBOT AI - Chatbot Widget ===
Contributors: amrobotai
Tags: chatbot, ai, customer support
Requires at least: 5.0
Tested up to: 6.4
Requires PHP: 7.4
Stable tag: 2.2.0
License: GPLv2

Professional AI chatbot for ${safeBotName} with perfect mobile support and live chat handoff.

== Description ==

AmroBOT AI provides 24/7 customer support with AI conversations, live chat, and appointments.

== Installation ==

1. Upload and activate
2. Your chatbot is live!
3. Customize in AmroBOT AI menu

== Changelog ==

= 2.1.0 =
* Direct iframe embedding - No containers, headers, or footers
* Chatbot appears exactly as customized in the app
* Bot ID: ${safeBotId}

= 2.0.0 =
* Production release
`;

  return {
    [`${pluginSlug}/${pluginSlug}.php`]: mainFile,
    [`${pluginSlug}/includes/class-amrobot-admin.php`]: adminClass,
    [`${pluginSlug}/includes/class-amrobot-widget.php`]: widgetClass,
    [`${pluginSlug}/readme.txt`]: readme,
  };
}

async function createZipFile(files: Record<string, string>, baseName: string): Promise<Uint8Array> {
  const zip = new JSZip();

  for (const [filename, content] of Object.entries(files)) {
    zip.file(filename, content);
  }

  const zipData = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 }
  });

  return zipData;
}
