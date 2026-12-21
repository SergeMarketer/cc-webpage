import { PLACEHOLDER, type ConfigInput } from '../lib/config';

/**
 * The single authority for public contact destinations, the site origin and the video path.
 * Fill the four TO FILL values before launch. A launch build fails until they are valid.
 * Local demos and tests use fixture values from tests/fixtures (never from this file).
 */
export const SITE_SETTINGS: ConfigInput = {
  CONTACT_EMAIL: 'hello@botketer.com',
  BOOKING_URL: 'https://cal.com/serge-ai-automation/discovery-call-project',
  LINKEDIN_URL: 'https://www.linkedin.com/in/sergepetryk',
  SITE_URL: 'https://cc-webpage.vercel.app',
  VIDEO_PATH: '/media/serge.mp4',
};
