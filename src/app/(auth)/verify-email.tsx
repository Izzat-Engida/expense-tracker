import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  AppState,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Main,
  AppText,
  HankoStamp,
  JapaneseIcon,
} from '@/components/ui';
import { Fonts, useThemeColors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';
import {
  checkEmailVerificationAndRefresh,
  resendVerificationEmail,
  signOutFirebase,
  getAuthErrorMessage,
} from '@/services/firebaseAuth';
import { triggerAuthHaptic } from '@/utils/haptics';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { colors } = useThemeColors();

  const pendingVerification = useAuthStore((s) => s.pendingVerification);
  const setPendingVerification = useAuthStore((s) => s.setPendingVerification);
  const signInExistingAccount = useAuthStore((s) => s.signInExistingAccount);

  const [isChecking, setIsChecking] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const checkInFlightRef = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const verifyAndComplete = useCallback(
    async (manual: boolean) => {
      if (!pendingVerification || checkInFlightRef.current) return;
      checkInFlightRef.current = true;
      if (manual) {
        setIsChecking(true);
      }

      try {
        const result = await checkEmailVerificationAndRefresh();
        if (!result) {
          if (manual) {
            Alert.alert(
              'Session Expired',
              'Please sign in again to continue verification.'
            );
            setPendingVerification(null);
            router.replace('/(auth)/login');
          }
          return;
        }

        if (result.verified) {
          await signInExistingAccount(
            result.profile,
            result.tokens,
            pendingVerification.password
          );
          triggerAuthHaptic.success();
          router.replace('/(tabs)');
          return;
        }

        if (manual) {
          triggerAuthHaptic.medium();
          Alert.alert(
            'Not Verified Yet',
            `Please open the verification link sent to ${pendingVerification.email}, then return here and try again.`
          );
        }
      } catch (err: any) {
        if (manual) {
          Alert.alert('Verification Check Failed', getAuthErrorMessage(err));
        }
      } finally {
        checkInFlightRef.current = false;
        if (manual) {
          setIsChecking(false);
        }
      }
    },
    [pendingVerification, router, setPendingVerification, signInExistingAccount]
  );

  // Auto-check verification when returning from the email app / browser.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        verifyAndComplete(false);
      }
    });
    return () => subscription.remove();
  }, [verifyAndComplete]);

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    triggerAuthHaptic.selection();
    setIsResending(true);
    try {
      await resendVerificationEmail();
      triggerAuthHaptic.success();
      setCooldown(RESEND_COOLDOWN_SECONDS);
      Alert.alert(
        'Verification Sent',
        `A fresh verification link has been sent to ${pendingVerification?.email}.`
      );
    } catch (err: any) {
      Alert.alert('Notice', getAuthErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  const handleCancel = async () => {
    triggerAuthHaptic.selection();
    await signOutFirebase();
    setPendingVerification(null);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(auth)/onboarding');
    }
  };

  if (!pendingVerification) {
    return (
      <Main showArt artOpacity={0.11} contentContainerStyle={styles.container}>
        <View style={styles.contentWrap}>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <AppText variant="serifTitle" style={styles.welcomeTitle}>
              No pending verification
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Please return to sign up or sign in to continue.
            </AppText>
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: colors.textPrimary }]}
              onPress={() => router.replace('/(auth)/onboarding')}
            >
              <AppText variant="bodyBold" color={colors.background} style={styles.buttonText}>
                Return to onboarding
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </Main>
    );
  }

  return (
    <Main showArt artOpacity={0.11} contentContainerStyle={styles.container}>
      <View style={styles.contentWrap}>
        {/* Header Row */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleCancel}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <JapaneseIcon
              name="chevronLeft"
              size={16}
              color={colors.textPrimary}
              strokeWidth={2.2}
            />
            <AppText variant="caption" color={colors.textPrimary} style={styles.backBtnText}>
              Back
            </AppText>
          </TouchableOpacity>

          <HankoStamp size="sm" />
        </View>

        {/* Welcome Block */}
        <View style={styles.welcomeBlock}>
          <View style={styles.brandLockup}>
            <AppText style={styles.kanjiLogo}>余白</AppText>
            <AppText variant="caption" color={colors.textSecondary} style={styles.romajiSub}>
              Y O H A K U
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textSecondary} style={styles.welcomeKicker}>
            確認 · Email verification
          </AppText>
          <AppText variant="serifTitle" style={styles.welcomeTitle}>
            Check your inbox.
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={styles.welcomeSubtitle}>
            We sent a verification link to{' '}
            <AppText variant="bodyBold" color={colors.textPrimary}>
              {pendingVerification.email}
            </AppText>
            . Tap the link in your email, then return here to open your ledger.
          </AppText>
        </View>

        {/* Info Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <AppText variant="caption" color={colors.textSecondary} style={styles.cardHint}>
            Your account and ledger will only be saved after your email is verified. Returning to the app after tapping the link will check automatically.
          </AppText>

          <TouchableOpacity
            activeOpacity={0.8}
            disabled={isChecking}
            style={[styles.primaryButton, { backgroundColor: colors.textPrimary }]}
            onPress={() => verifyAndComplete(true)}
          >
            {isChecking ? (
              <View style={styles.buttonLoadingRow}>
                <ActivityIndicator size="small" color={colors.background} />
                <AppText variant="bodyBold" color={colors.background} style={styles.buttonText}>
                  Checking…
                </AppText>
              </View>
            ) : (
              <AppText variant="bodyBold" color={colors.background} style={styles.buttonText}>
                I&apos;ve verified my email
              </AppText>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            disabled={isResending || cooldown > 0}
            style={[
              styles.secondaryButton,
              {
                borderColor: colors.border,
                backgroundColor: colors.cardElevated,
                opacity: cooldown > 0 ? 0.6 : 1,
              },
            ]}
            onPress={handleResend}
          >
            {isResending ? (
              <ActivityIndicator size="small" color={colors.textPrimary} />
            ) : (
              <AppText variant="bodyBold" color={colors.textPrimary} style={styles.secondaryButtonText}>
                {cooldown > 0
                  ? `Resend email in ${cooldown}s`
                  : 'Resend verification email'}
              </AppText>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleCancel}
          style={styles.cancelLink}
        >
          <AppText variant="caption" color={colors.textSecondary}>
            Use a different email address
          </AppText>
        </TouchableOpacity>

        <AppText variant="caption" color={colors.textMuted} style={styles.footerText}>
          Less noise. More intention.
        </AppText>
      </View>
    </Main>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
  },
  contentWrap: {
    maxWidth: 340,
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  backBtnText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
  },
  welcomeBlock: {
    paddingHorizontal: 4,
    gap: 4,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 4,
  },
  kanjiLogo: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 2,
  },
  romajiSub: {
    fontSize: 10,
    letterSpacing: 3,
  },
  welcomeKicker: {
    fontSize: 11,
    marginTop: 2,
  },
  welcomeTitle: {
    fontSize: 22,
  },
  welcomeSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHint: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 4,
  },
  primaryButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    fontSize: 14,
  },
  buttonLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButton: {
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 13,
  },
  cancelLink: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  footerText: {
    textAlign: 'center',
    marginVertical: 10,
    fontSize: 11,
  },
});
