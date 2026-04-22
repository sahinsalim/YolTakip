import React, { useEffect, useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

export default function LiveClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');

  return (
    <View style={styles.wrap}>
      <Text style={styles.time}>
        {h}:{m}
      </Text>
      <Text style={styles.sec}>:{s}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'baseline' },
  time: {
    fontFamily: 'monospace',
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.accent,
  },
  sec: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: COLORS.accent,
    opacity: 0.5,
  },
});
