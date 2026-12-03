import { createContext, useContext } from 'react';
import { Text, type TextProps } from 'react-native';

/**
 * Default text colour for ThemedText. Primary (gold) buttons set this to a
 * dark colour so their labels stay readable.
 */
export const DefaultTextColorContext = createContext<string>('white');

export default function ThemedText({ style, className, ...rest }: TextProps) {
  const defaultColor = useContext(DefaultTextColorContext);
  const hasColorClass = className
    ?.trim()
    .split(/\s+/g)
    .some((c) => c.match(/^(\S+:)?text-\w+-\d+/));
  const hasTextWeightClass = className
    ?.trim()
    .split(/\s+/g)
    .some((c) =>
      c.match(
        /^(\S+:)?font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)/
      )
    );
  return (
    <Text
      style={[
        style,
        hasTextWeightClass ? {} : { fontWeight: 'normal' },
        hasColorClass ? {} : { color: defaultColor },
      ]}
      className={className}
      {...rest}
    >
      {rest.children}
    </Text>
  );
}
