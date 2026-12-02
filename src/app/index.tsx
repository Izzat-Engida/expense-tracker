import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Main, HankoStamp, AppText } from '@/components/ui';
import { Fonts, useThemeColors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';

const SPLASH_MIN_DURATION_MS = 950;

export default function Index() {
  const { colors } = useThemeColors();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const accounts = useAuthStore((s) => s.accounts);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const initAuth = useAuthStore((s) => s.initAuth);

  const [minDelayDone, setMinDelayDone] = useState(false);

  // Orchestrated Japanese ink & hanko entrance
  const stampOpacity = useSharedValue(0);
  const stampScale = useSharedValue(1.18);
  const stampRotate = useSharedValue(-4);
  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(10);
  const ruleWidth = useSharedValue(0);
  const mottoOpacity = useSharedValue(0);
  const dotOpacity = useSharedValue(0.35);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinDelayDone(true);
    }, SPLASH_MIN_DURATION_MS);

    stampOpacity.value = withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) });
    stampScale.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.back(1.4)) });
    stampRotate.value = withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) });

    titleOpacity.value = withDelay(
      180,
      withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })
    );
    titleTranslateY.value = withDelay(
      180,
      withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
    );

    ruleWidth.value = withDelay(
      340,
      withTiming(44, { duration: 400, easing: Easing.out(Easing.cubic) })
    );

    mottoOpacity.value = withDelay(
      460,
      withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) })
    );

    dotOpacity.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 650, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 650, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      )
    );

    return () => clearTimeout(timer);
  }, [
    dotOpacity,
    mottoOpacity,
    ruleWidth,
    stampOpacity,
    stampRotate,
    stampScale,
    titleOpacity,
    titleTranslateY,
  ]);

  const stampStyle = useAnimatedStyle(() => ({
    opacity: stampOpacity.value,
    transform: [
      { scale: stampScale.value },
      { rotate: `${stampRotate.value}deg` },
    ],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const ruleStyle = useAnimatedStyle(() => ({
    width: ruleWidth.value,
  }));

  const mottoStyle = useAnimatedStyle(() => ({
    opacity: mottoOpacity.value,
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  if (!isInitialized || !minDelayDone) {
    return (
      <Main
        showArt
        artOpacity={0.14}
        scrollable={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.centerStage}>
          <Animated.View style={[styles.stampWrap, stampStyle]}>
            <HankoStamp size="md" />
          </Animated.View>

          <Animated.View style={[styles.brandLockup, titleStyle]}>
            <AppText style={[styles.kanjiLogo, { color: colors.textPrimary }]}>
              余白
            </AppText>
            <AppText
              variant="caption"
              color={colors.textSecondary}
              style={styles.romajiSub}
            >
              Y O H A K U
            </AppText>
          </Animated.View>

          <Animated.View
            style={[
              styles.inkRule,
              { backgroundColor: colors.border },
              ruleStyle,
            ]}
          />

          <Animated.View style={[styles.mottoWrap, mottoStyle]}>
            <AppText variant="caption" color={colors.textSecondary} style={styles.jpMotto}>
              静かな家計簿
            </AppText>
            <AppText variant="caption" color={colors.textMuted} style={styles.enMotto}>
              Less noise. More intention.
            </AppText>
          </Animated.View>
        </View>

        <Animated.View style={[styles.footerPulse, dotStyle]}>
          <View style={[styles.hankoDot, { backgroundColor: colors.hankoRed }]} />
        </Animated.View>
      </Main>
    );
  }

  if (accounts.length === 0) {
    return <Redirect href="/(auth)/onboarding" />;
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/select-account" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 40,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  stampWrap: {
    marginBottom: 4,
  },
  brandLockup: {
    alignItems: 'center',
    gap: 4,
  },
  kanjiLogo: {
    fontFamily: Fonts.serif,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: 6,
  },
  romajiSub: {
    fontSize: 11,
    letterSpacing: 4,
  },
  inkRule: {
    height: 1,
    marginVertical: 2,
  },
  mottoWrap: {
    alignItems: 'center',
    gap: 4,
  },
  jpMotto: {
    fontSize: 12,
    letterSpacing: 2,
  },
  enMotto: {
    fontSize: 11,
  },
  footerPulse: {
    paddingBottom: 12,
    alignItems: 'center',
  },
  hankoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
