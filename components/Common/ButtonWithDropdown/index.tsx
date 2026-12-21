import { DefaultTextColorContext } from '@app/components/Common/ThemedText';
import { withProperties } from '@app/utils/typeHelpers';
import { ChevronDown } from '@nandorojo/heroicons/24/solid';
import type { LinkProps } from 'expo-router';
import { Link } from 'expo-router';
import { useState } from 'react';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import { Pressable, View } from 'react-native';
import Popover, { PopoverPlacement } from 'react-native-popover-view';

interface DropdownItemProps extends PressableProps {
  buttonType?: 'primary' | 'ghost';
}

const DropdownItem = ({
  children,
  buttonType = 'primary',
  ...props
}: DropdownItemProps) => {
  let styleClass = 'button-md text-white';

  switch (buttonType) {
    case 'ghost':
      styleClass +=
        ' bg-transparent rounded hover:bg-gradient-to-br from-indigo-600 to-purple-600 text-white focus:border-gray-500 focus:text-white';
      break;
    default:
      styleClass +=
        ' bg-indigo-600 rounded hover:bg-indigo-500 focus:border-indigo-700 focus:text-white';
  }
  return (
    <Pressable
      className={`flex cursor-pointer flex-row items-center gap-4 px-4 py-2 text-sm leading-5 focus:outline-none ${styleClass}`}
      {...props}
    >
      {children}
    </Pressable>
  );
};

interface ButtonWithDropdownProps {
  text: React.ReactNode;
  dropdownIcon?: React.ReactNode;
  buttonType?: 'primary' | 'ghost';
  popoverStyle?: StyleProp<ViewStyle>;
}
interface ButtonProps
  extends Omit<PressableProps, 'children'>, ButtonWithDropdownProps {
  children?: React.ReactNode | ((close: () => void) => React.ReactNode);
  as?: 'button';
}
interface AnchorProps extends LinkProps, ButtonWithDropdownProps {
  as: 'link';
}

const ButtonWithDropdown = ({
  as,
  text,
  children,
  dropdownIcon,
  className,
  buttonType = 'primary',
  popoverStyle,
  ...props
}: ButtonProps | AnchorProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const styleClasses = {
    mainButtonClasses: 'button-md text-white border',
    dropdownSideButtonClasses: 'button-md border',
    dropdownClasses: 'button-md',
  };

  switch (buttonType) {
    case 'ghost':
      styleClasses.mainButtonClasses +=
        ' bg-transparent border-gray-600 hover:border-gray-200 focus:border-gray-100 active:border-gray-100';
      styleClasses.dropdownSideButtonClasses = styleClasses.mainButtonClasses;
      styleClasses.dropdownClasses +=
        ' bg-gray-800 border border-gray-700 bg-opacity-80 p-1 backdrop-blur';
      break;
    default:
      // Plex gold with dark labels, a bit larger so it's easy to tap
      styleClasses.mainButtonClasses +=
        ' bg-indigo-500 border-indigo-500 hover:bg-indigo-400 active:bg-indigo-600 active:border-indigo-600 focus:ring-blue focus:border-blue-200 py-3 px-5';
      styleClasses.dropdownSideButtonClasses +=
        ' bg-indigo-500 border-indigo-600 hover:bg-indigo-400 active:bg-indigo-600 focus:ring-blue focus:border-blue-200 py-3';
      styleClasses.dropdownClasses += ' bg-indigo-500 p-1';
  }
  const labelColor = buttonType === 'ghost' ? 'white' : '#141414';

  return (
    <DefaultTextColorContext.Provider value={labelColor}>
    <View className="relative inline-flex flex-row rounded-md shadow-sm">
      {as === 'link' ? (
        <Link {...(props as LinkProps)} asChild>
          <Pressable
            className={`relative z-10 inline-flex flex-row items-center justify-center gap-2 px-4 py-2 text-sm font-medium leading-5 transition duration-150 ease-in-out hover:z-30 focus:z-30 focus:outline-none ${
              styleClasses.mainButtonClasses
            } ${children ? 'rounded-l-md rounded-r-none' : 'rounded-md'} ${className}`}
          >
            {text}
          </Pressable>
        </Link>
      ) : (
        <Pressable
          {...(props as PressableProps)}
          className={`relative z-10 inline-flex flex-row items-center gap-2 px-4 py-2 text-sm font-medium leading-5 transition duration-150 ease-in-out hover:z-30 focus:z-30 focus:outline-none ${
            styleClasses.mainButtonClasses
          } ${children ? 'rounded-l-md rounded-r-none' : 'rounded-md'} ${className}`}
        >
          {text}
        </Pressable>
      )}
      {children && (
        <View className="relative -ml-px block">
          <Popover
            isVisible={isOpen}
            onRequestClose={() => setIsOpen(false)}
            placement={PopoverPlacement.FLOATING}
            popoverShift={{ x: 0, y: 0 }}
            from={
              <Pressable
                onPressIn={() => setIsOpen(true)}
                className={`relative z-20 inline-flex flex-row items-center rounded-r-md px-2 py-2 text-sm font-medium leading-5 text-white transition duration-150 ease-in-out hover:z-20 focus:z-20 ${styleClasses.dropdownSideButtonClasses}`}
              >
                {dropdownIcon ? dropdownIcon : <ChevronDown color={labelColor} />}
              </Pressable>
            }
            popoverStyle={{
              backgroundColor: 'transparent',
              ...(popoverStyle as object),
            }}
            arrowSize={{ width: 0, height: 0 }}
            animationConfig={{ duration: 0 }}
          >
            <View className="z-40 w-56 rounded-md shadow-lg">
              <View
                className={`rounded-md ring-1 ring-black ring-opacity-5 ${styleClasses.dropdownClasses}`}
              >
                <View className="py-1">
                  {typeof children === 'function'
                    ? children(() => setIsOpen(false))
                    : children}
                </View>
              </View>
            </View>
          </Popover>
        </View>
      )}
    </View>
    </DefaultTextColorContext.Provider>
  );
};
export default withProperties(ButtonWithDropdown, { Item: DropdownItem });
