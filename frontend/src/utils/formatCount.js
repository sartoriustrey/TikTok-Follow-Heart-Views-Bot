export const formatCount = (count) => {
  if (!count || count === 0) return '0';
  
  if (count < 1000) {
    return count.toString();
  } else if (count < 10000) {
    const k = (count / 1000).toFixed(1);
    return k.endsWith('.0') ? `${Math.floor(count / 1000)}K` : `${k}K`;
  } else if (count < 1000000) {
    return `${Math.floor(count / 1000)}K`;
  } else if (count < 10000000) {
    const m = (count / 1000000).toFixed(1);
    return m.endsWith('.0') ? `${Math.floor(count / 1000000)}M` : `${m}M`;
  } else {
    return `${Math.floor(count / 1000000)}M`;
  }
};
