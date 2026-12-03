import Svg, { Circle, Path } from 'react-native-svg';

/** Plex Request mark: gold play button with a white "request" plus badge. */
export default function AppLogo({
  size = 28,
  ringColor = '#141414',
}: {
  size?: number;
  /** colour behind the badge ring (match the background it sits on) */
  ringColor?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="8 4 56 56"
      accessibilityLabel="Plex Request"
    >
      <Path
        d="M18 12.5v39a3 3 0 0 0 4.6 2.5l30-19.5a3 3 0 0 0 0-5L22.6 10A3 3 0 0 0 18 12.5z"
        fill="#e5a00d"
      />
      <Circle
        cx={47}
        cy={47}
        r={12}
        fill="#ffffff"
        stroke={ringColor}
        strokeWidth={4}
      />
      <Path
        d="M47 41v12M41 47h12"
        stroke="#141414"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}
