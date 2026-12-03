import { DefaultTextColorContext } from '@app/components/Common/ThemedText';
import { Pressable, Text, type TextProps } from 'react-native';

export type ButtonType = 'primary' | 'success' | 'danger' | 'ghost';

export type ButtonProps = TextProps & {
  onClick: () => void;
  forceClassName?: string;
  buttonType?: ButtonType;
  pressableProps?: React.ComponentProps<typeof Pressable>;
};

export default function Button({
  onClick,
  className,
  disabled,
  forceClassName,
  children,
  buttonType = 'primary',
  pressableProps,
  ...rest
}: ButtonProps) {
  const baseClassName =
    'self-start whitespace-nowrap rounded-md px-4 py-2 text-sm leading-5 transition duration-150 ease-in-out disabled:opacity-50';
  const typeClassNames = {
    primary:
      'border border-indigo-500 bg-indigo-500 text-gray-900 hover:border-indigo-400 hover:bg-indigo-400 focus:border-indigo-200 focus:ring-indigo focus:outline-none active:border-indigo-600 active:bg-indigo-600',
    success:
      'border border-green-500 bg-green-600/80 text-white hover:border-green-500 hover:bg-green-600/100 focus:border-green-700 focus:ring-green-500 focus:outline-none active:border-green-700 active:bg-opacity-100',
    danger:
      'border border-red-500 bg-red-600/80 text-white hover:border-red-500 hover:bg-red-600/100 focus:border-red-700 focus:ring-red-500 focus:outline-none active:border-red-700 active:bg-opacity-100',
    ghost:
      'border border-gray-600 bg-gray-800/80 text-white hover:border-gray-200 focus:border-gray-100 focus:ring-indigo active:border-gray-100',
  };
  const buttonClassName =
    forceClassName ||
    `${baseClassName} ${typeClassNames[buttonType]} ${className}`;

  const hasTextWeightClass = className
    ?.trim()
    .split(/\s+/g)
    .some((c) =>
      c.match(
        /^(\S+:)?font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)/
      )
    );

  // Gold buttons get dark labels; everything else stays white
  const labelColor =
    buttonType === 'primary' && !forceClassName ? '#141414' : 'white';

  return (
    <Pressable
      onPress={onClick}
      className={buttonClassName}
      disabled={disabled}
      {...pressableProps}
    >
      <DefaultTextColorContext.Provider value={labelColor}>
        {typeof children === 'string' ? (
          <Text
            style={[
              hasTextWeightClass ? {} : { fontWeight: 'normal' },
              { color: labelColor },
              rest.style,
            ]}
            className="inline-flex items-center justify-center"
            {...rest}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </DefaultTextColorContext.Provider>
    </Pressable>
  );
}
