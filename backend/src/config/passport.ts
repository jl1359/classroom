import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { prisma } from './prisma';
import { env } from './env';

if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.GOOGLE_CALLBACK_URL,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(new Error('No email from Google profile'), undefined);
          }

          // Check if user exists by googleId
          let user = await prisma.user.findUnique({
            where: { googleId: profile.id },
          });

          if (!user) {
            // Check if email already registered (link accounts)
            const existingByEmail = await prisma.user.findUnique({
              where: { email },
            });

            if (existingByEmail) {
              // Link Google account to existing user
              user = await prisma.user.update({
                where: { email },
                data: {
                  googleId: profile.id,
                  avatar: existingByEmail.avatar || profile.photos?.[0]?.value,
                },
              });
            } else {
              // Create new user from Google profile
              user = await prisma.user.create({
                data: {
                  email,
                  name: profile.displayName || email.split('@')[0],
                  googleId: profile.id,
                  avatar: profile.photos?.[0]?.value,
                  role: 'STUDENT',
                },
              });
            }
          }

          return done(null, user);
        } catch (error) {
          return done(error as Error, undefined);
        }
      }
    )
  );
}

export default passport;
