import { PLACEHOLDER, type ConfigInput } from '../lib/config';

/**
 * The single authority for public contact destinations, the site origin and the video path.
 * Fill the four TO FILL values before launch. A launch build fails until they are valid.
 * Local demos and tests use fixture values from tests/fixtures (never from this file).
 */
export const SITE_SETTINGS: ConfigInput = {
  CONTACT_EMAIL: PLACEHOLDER,
  BOOKING_URL: PLACEHOLDER,
  LINKEDIN_URL: PLACEHOLDER,
  SITE_URL: PLACEHOLDER,
  VIDEO_PATH: '/media/serge.mp4',
};
