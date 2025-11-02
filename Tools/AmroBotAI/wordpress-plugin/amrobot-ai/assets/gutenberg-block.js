/**
 * AmroBOT AI - Gutenberg Block
 * Allows users to add chatbot widget using Gutenberg editor
 */

(function (wp) {
  const { registerBlockType } = wp.blocks;
  const { TextControl, SelectControl, ColorPicker, ToggleControl, PanelBody } = wp.components;
  const { InspectorControls } = wp.blockEditor;
  const { createElement: el, Fragment } = wp.element;

  registerBlockType('amrobot/chatbot', {
    title: 'AmroBOT AI Chatbot',
    description: 'Add AI-powered chatbot to your page',
    icon: 'format-chat',
    category: 'widgets',
    attributes: {
      botId: {
        type: 'string',
        default: '',
      },
      position: {
        type: 'string',
        default: 'bottom-right',
      },
      theme: {
        type: 'string',
        default: 'light',
      },
      primaryColor: {
        type: 'string',
        default: '#3b82f6',
      },
      autoOpen: {
        type: 'boolean',
        default: false,
      },
      delay: {
        type: 'number',
        default: 0,
      },
    },

    edit: function (props) {
      const { attributes, setAttributes } = props;
      const { botId, position, theme, primaryColor, autoOpen, delay } = attributes;

      return el(
        Fragment,
        {},
        el(
          InspectorControls,
          {},
          el(
            PanelBody,
            { title: 'Chatbot Settings', initialOpen: true },
            el(TextControl, {
              label: 'Bot ID',
              value: botId,
              onChange: (value) => setAttributes({ botId: value }),
              help: 'Enter your Bot ID from AmroBOT Dashboard',
            }),
            el(SelectControl, {
              label: 'Position',
              value: position,
              options: [
                { label: 'Bottom Right', value: 'bottom-right' },
                { label: 'Bottom Left', value: 'bottom-left' },
                { label: 'Top Right', value: 'top-right' },
                { label: 'Top Left', value: 'top-left' },
              ],
              onChange: (value) => setAttributes({ position: value }),
            }),
            el(SelectControl, {
              label: 'Theme',
              value: theme,
              options: [
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
                { label: 'Auto (System)', value: 'auto' },
              ],
              onChange: (value) => setAttributes({ theme: value }),
            }),
            el(
              'div',
              { style: { marginBottom: '16px' } },
              el('label', { style: { display: 'block', marginBottom: '8px' } }, 'Primary Color'),
              el(ColorPicker, {
                color: primaryColor,
                onChangeComplete: (value) => setAttributes({ primaryColor: value.hex }),
              })
            ),
            el(ToggleControl, {
              label: 'Auto Open',
              checked: autoOpen,
              onChange: (value) => setAttributes({ autoOpen: value }),
              help: 'Automatically open widget on page load',
            }),
            autoOpen &&
              el(TextControl, {
                label: 'Auto Open Delay (seconds)',
                type: 'number',
                value: delay,
                onChange: (value) => setAttributes({ delay: parseInt(value) || 0 }),
                min: 0,
                max: 60,
              })
          )
        ),
        el(
          'div',
          {
            className: 'amrobot-block-preview',
            style: {
              padding: '40px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '8px',
              textAlign: 'center',
              color: 'white',
            },
          },
          el('div', { style: { fontSize: '48px', marginBottom: '16px' } }, '🤖'),
          el('h3', { style: { margin: '0 0 8px 0', color: 'white' } }, 'AmroBOT AI Chatbot'),
          botId
            ? el('p', { style: { margin: '0', opacity: '0.9' } }, `Bot ID: ${botId}`)
            : el(
                'p',
                { style: { margin: '0', opacity: '0.9' } },
                'Enter your Bot ID in the sidebar settings →'
              ),
          el(
            'div',
            {
              style: {
                marginTop: '20px',
                padding: '12px 24px',
                background: 'rgba(255,255,255,0.2)',
                borderRadius: '6px',
                display: 'inline-block',
              },
            },
            el('small', {}, `Position: ${position} | Theme: ${theme}`)
          )
        )
      );
    },

    save: function (props) {
      const { attributes } = props;
      const { botId, position, theme, primaryColor, autoOpen, delay } = attributes;

      if (!botId) {
        return null;
      }

      // Generate shortcode
      let shortcode = `[amrobot id="${botId}"`;
      if (position !== 'bottom-right') shortcode += ` position="${position}"`;
      if (theme !== 'light') shortcode += ` theme="${theme}"`;
      if (primaryColor !== '#3b82f6') shortcode += ` color="${primaryColor}"`;
      if (autoOpen) shortcode += ` autoopen="true"`;
      if (delay > 0) shortcode += ` delay="${delay}"`;
      shortcode += ']';

      return el('div', { 'data-amrobot-shortcode': shortcode }, shortcode);
    },
  });
})(window.wp);
