<?php
/**
 * Plugin Name: AmroBOT AI Chatbot
 * Plugin URI: https://amrobotai.com
 * Description: Add AI-powered chatbot to your WordPress site with appointment booking and support tickets
 * Version: 1.0.0
 * Author: Agentic AI Ltd
 * Author URI: https://agentic-ai.ltd
 * License: GPL-2.0+
 * License URI: http://www.gnu.org/licenses/gpl-2.0.txt
 * Text Domain: amrobot-ai
 * Domain Path: /languages
 */

// Exit if accessed directly
if (!defined('ABSPATH')) {
    exit;
}

// Define plugin constants
define('AMROBOT_VERSION', '1.0.0');
define('AMROBOT_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('AMROBOT_PLUGIN_URL', plugin_dir_url(__FILE__));

class AmroBot_AI {

    private static $instance = null;

    public static function get_instance() {
        if (self::$instance == null) {
            self::$instance = new AmroBot_AI();
        }
        return self::$instance;
    }

    private function __construct() {
        // Initialize plugin
        add_action('init', array($this, 'init'));
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'register_settings'));
        add_action('wp_footer', array($this, 'render_widget'));
        add_shortcode('amrobot', array($this, 'shortcode_handler'));

        // Add Gutenberg block
        add_action('enqueue_block_editor_assets', array($this, 'register_gutenberg_block'));
    }

    public function init() {
        load_plugin_textdomain('amrobot-ai', false, dirname(plugin_basename(__FILE__)) . '/languages');
    }

    public function add_admin_menu() {
        add_options_page(
            __('AmroBOT AI Settings', 'amrobot-ai'),
            __('AmroBOT AI', 'amrobot-ai'),
            'manage_options',
            'amrobot-ai',
            array($this, 'settings_page')
        );
    }

    public function register_settings() {
        register_setting('amrobot_ai_settings', 'amrobot_bot_id');
        register_setting('amrobot_ai_settings', 'amrobot_position');
        register_setting('amrobot_ai_settings', 'amrobot_theme');
        register_setting('amrobot_ai_settings', 'amrobot_auto_open');
        register_setting('amrobot_ai_settings', 'amrobot_delay');
        register_setting('amrobot_ai_settings', 'amrobot_primary_color');
        register_setting('amrobot_ai_settings', 'amrobot_exclude_pages');
    }

    public function settings_page() {
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>

            <div class="amrobot-admin-header" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 8px; margin: 20px 0; color: white;">
                <h2 style="margin: 0; color: white;">🤖 AmroBOT AI Chatbot</h2>
                <p style="margin: 10px 0 0 0; opacity: 0.9;">Add intelligent AI chatbot to your WordPress site</p>
            </div>

            <form method="post" action="options.php">
                <?php
                settings_fields('amrobot_ai_settings');
                do_settings_sections('amrobot_ai_settings');
                ?>

                <table class="form-table">
                    <tr>
                        <th scope="row">
                            <label for="amrobot_bot_id"><?php _e('Bot ID', 'amrobot-ai'); ?></label>
                        </th>
                        <td>
                            <input type="text"
                                   id="amrobot_bot_id"
                                   name="amrobot_bot_id"
                                   value="<?php echo esc_attr(get_option('amrobot_bot_id')); ?>"
                                   class="regular-text"
                                   required
                            />
                            <p class="description">
                                <?php _e('Get your Bot ID from', 'amrobot-ai'); ?>
                                <a href="https://amrobotai.com/dashboard" target="_blank">AmroBOT Dashboard</a>
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="amrobot_position"><?php _e('Widget Position', 'amrobot-ai'); ?></label>
                        </th>
                        <td>
                            <select id="amrobot_position" name="amrobot_position">
                                <?php
                                $position = get_option('amrobot_position', 'bottom-right');
                                $positions = array(
                                    'bottom-right' => __('Bottom Right', 'amrobot-ai'),
                                    'bottom-left' => __('Bottom Left', 'amrobot-ai'),
                                    'top-right' => __('Top Right', 'amrobot-ai'),
                                    'top-left' => __('Top Left', 'amrobot-ai'),
                                );
                                foreach ($positions as $value => $label) {
                                    printf(
                                        '<option value="%s" %s>%s</option>',
                                        esc_attr($value),
                                        selected($position, $value, false),
                                        esc_html($label)
                                    );
                                }
                                ?>
                            </select>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="amrobot_theme"><?php _e('Theme', 'amrobot-ai'); ?></label>
                        </th>
                        <td>
                            <select id="amrobot_theme" name="amrobot_theme">
                                <?php
                                $theme = get_option('amrobot_theme', 'light');
                                $themes = array(
                                    'light' => __('Light', 'amrobot-ai'),
                                    'dark' => __('Dark', 'amrobot-ai'),
                                    'auto' => __('Auto (System)', 'amrobot-ai'),
                                );
                                foreach ($themes as $value => $label) {
                                    printf(
                                        '<option value="%s" %s>%s</option>',
                                        esc_attr($value),
                                        selected($theme, $value, false),
                                        esc_html($label)
                                    );
                                }
                                ?>
                            </select>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="amrobot_primary_color"><?php _e('Primary Color', 'amrobot-ai'); ?></label>
                        </th>
                        <td>
                            <input type="color"
                                   id="amrobot_primary_color"
                                   name="amrobot_primary_color"
                                   value="<?php echo esc_attr(get_option('amrobot_primary_color', '#3b82f6')); ?>"
                            />
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <?php _e('Auto Open', 'amrobot-ai'); ?>
                        </th>
                        <td>
                            <label>
                                <input type="checkbox"
                                       id="amrobot_auto_open"
                                       name="amrobot_auto_open"
                                       value="1"
                                       <?php checked(get_option('amrobot_auto_open'), 1); ?>
                                />
                                <?php _e('Automatically open widget on page load', 'amrobot-ai'); ?>
                            </label>
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="amrobot_delay"><?php _e('Auto Open Delay (seconds)', 'amrobot-ai'); ?></label>
                        </th>
                        <td>
                            <input type="number"
                                   id="amrobot_delay"
                                   name="amrobot_delay"
                                   value="<?php echo esc_attr(get_option('amrobot_delay', '0')); ?>"
                                   min="0"
                                   max="60"
                                   step="1"
                            />
                        </td>
                    </tr>

                    <tr>
                        <th scope="row">
                            <label for="amrobot_exclude_pages"><?php _e('Exclude Pages', 'amrobot-ai'); ?></label>
                        </th>
                        <td>
                            <textarea id="amrobot_exclude_pages"
                                      name="amrobot_exclude_pages"
                                      rows="4"
                                      class="large-text"
                            ><?php echo esc_textarea(get_option('amrobot_exclude_pages')); ?></textarea>
                            <p class="description">
                                <?php _e('Enter page IDs separated by commas to exclude widget from those pages', 'amrobot-ai'); ?>
                            </p>
                        </td>
                    </tr>
                </table>

                <?php submit_button(); ?>
            </form>

            <div class="amrobot-help" style="background: #f0f0f1; padding: 20px; border-radius: 8px; margin-top: 30px;">
                <h3><?php _e('Using the Shortcode', 'amrobot-ai'); ?></h3>
                <p><?php _e('You can also embed the chatbot on specific pages using the shortcode:', 'amrobot-ai'); ?></p>
                <code>[amrobot id="your-bot-id"]</code>

                <h3 style="margin-top: 20px;"><?php _e('Need Help?', 'amrobot-ai'); ?></h3>
                <p>
                    <a href="https://docs.amrobotai.com" target="_blank"><?php _e('Documentation', 'amrobot-ai'); ?></a> |
                    <a href="https://amrobotai.com/dashboard" target="_blank"><?php _e('Dashboard', 'amrobot-ai'); ?></a> |
                    <a href="mailto:info@agentic-ai.ltd"><?php _e('Support', 'amrobot-ai'); ?></a>
                </p>
            </div>
        </div>
        <?php
    }

    public function render_widget() {
        $bot_id = get_option('amrobot_bot_id');

        if (empty($bot_id)) {
            return;
        }

        // Check if current page should be excluded
        $exclude_pages = get_option('amrobot_exclude_pages');
        if (!empty($exclude_pages)) {
            $excluded_ids = array_map('trim', explode(',', $exclude_pages));
            if (in_array(get_the_ID(), $excluded_ids)) {
                return;
            }
        }

        $this->output_widget($bot_id);
    }

    public function shortcode_handler($atts) {
        $atts = shortcode_atts(array(
            'id' => get_option('amrobot_bot_id'),
            'position' => get_option('amrobot_position', 'bottom-right'),
            'theme' => get_option('amrobot_theme', 'light'),
        ), $atts);

        if (empty($atts['id'])) {
            return '';
        }

        ob_start();
        $this->output_widget($atts['id'], $atts);
        return ob_get_clean();
    }

    private function output_widget($bot_id, $options = array()) {
        // Determine environment
        $script_url = $this->get_script_url();

        $position = isset($options['position']) ? $options['position'] : get_option('amrobot_position', 'bottom-right');
        $theme = isset($options['theme']) ? $options['theme'] : get_option('amrobot_theme', 'light');
        $primary_color = get_option('amrobot_primary_color', '#3b82f6');
        $auto_open = get_option('amrobot_auto_open') ? 'true' : 'false';
        $delay = get_option('amrobot_delay', '0');

        ?>
        <script src="<?php echo esc_url($script_url); ?>" defer></script>
        <amrobot-chat
            bot-id="<?php echo esc_attr($bot_id); ?>"
            theme="<?php echo esc_attr($theme); ?>"
            position="<?php echo esc_attr($position); ?>"
            primary-color="<?php echo esc_attr($primary_color); ?>"
            <?php if ($auto_open === 'true'): ?>auto-open="true"<?php endif; ?>
            <?php if ($delay > 0): ?>delay="<?php echo esc_attr($delay); ?>"<?php endif; ?>
        ></amrobot-chat>
        <?php
    }

    private function get_script_url() {
        $hostname = $_SERVER['HTTP_HOST'];

        if (strpos($hostname, 'localhost') !== false) {
            return 'http://localhost:8080/widget-loader.js';
        }

        if (strpos($hostname, 'test.amrobotai.com') !== false) {
            return 'https://test.amrobotai.com/widget-loader.js';
        }

        return 'https://cdn.amrobotai.com/widget-loader.js';
    }

    public function register_gutenberg_block() {
        wp_enqueue_script(
            'amrobot-gutenberg-block',
            AMROBOT_PLUGIN_URL . 'assets/gutenberg-block.js',
            array('wp-blocks', 'wp-element', 'wp-editor'),
            AMROBOT_VERSION
        );
    }
}

// Initialize the plugin
AmroBot_AI::get_instance();
