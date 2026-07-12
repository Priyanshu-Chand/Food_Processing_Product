import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';

const configurePassport = (passport) => {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL } = process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) {
    return false;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: GOOGLE_CALLBACK_URL,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();

          if (!email) {
            done(null, false, { message: 'Google account did not provide an email address.' });
            return;
          }

          const existingUser = await User.findOne({
            $or: [{ email }, { googleId: profile.id }],
          });

          if (existingUser) {
            if (!existingUser.googleId) {
              existingUser.googleId = profile.id;
              existingUser.provider = 'google';
              await existingUser.save();
            }

            done(null, existingUser);
            return;
          }

          const user = await User.create({
            name: profile.displayName || email.split('@')[0],
            email,
            googleId: profile.id,
            provider: 'google',
          });

          done(null, user);
        } catch (error) {
          done(error);
        }
      },
    ),
  );

  return true;
};

export default configurePassport;
