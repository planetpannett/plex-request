import ThemedText from '@app/components/Common/ThemedText';
import { dropdownContainerMargins } from '@app/utils/dropdownHelpers';
import { ChevronDown } from '@nandorojo/heroicons/24/solid';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Dropdown, type IDropdownRef } from 'react-native-element-dropdown';

export interface SimpleSelectProps<T = { label: string; value: string }> {
  data: T[];
  value: T | string | null | undefined;
  onChange: (value: T) => void;
  placeholder?: string;
  renderItem?: (item: T, selected?: boolean) => React.ReactElement | null;
  disabled?: boolean;
  style?: object;
}

export default function SimpleSelect<T>({
  data,
  value,
  onChange,
  placeholder,
  renderItem,
  disabled,
  style,
}: SimpleSelectProps<T>) {
  const [isFocused, setIsFocused] = useState(false);
  const dropdownRef = useRef<IDropdownRef>(null);
  return (
    <Pressable
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onPress={() => dropdownRef.current?.open()}
      focusable
    >
      <Dropdown
        ref={dropdownRef}
        data={data}
        value={value}
        onChange={onChange}
        disable={disabled}
        placeholder={placeholder}
        labelField="label"
        valueField="value"
        autoScroll={false}
        renderRightIcon={() => (
          <ChevronDown color="#8a8a8a" width={20} height={20} />
        )}
        style={{
          backgroundColor: '#2e2e2e',
          borderWidth: 1,
          borderRadius: 6,
          borderColor: isFocused ? '#3b82f6' : '#8a8a8a',
          paddingRight: 8,
          ...style,
        }}
        containerStyle={{
          ...dropdownContainerMargins(4),
          backgroundColor: '#1f1f1f',
          borderWidth: 1,
          borderRadius: 6,
          borderColor: isFocused ? '#3b82f6' : '#8a8a8a',
        }}
        activeColor="#e5a00d"
        selectedTextStyle={{
          color: '#ffffff',
          fontSize: 12,
          marginLeft: 12,
          lineHeight: 32,
        }}
        placeholderStyle={{
          color: '#8a8a8a',
          fontSize: 12,
          marginLeft: 12,
          lineHeight: 32,
        }}
        renderItem={
          renderItem
            ? renderItem
            : (item) => (
                <View
                  style={{
                    padding: 8,
                  }}
                >
                  <ThemedText>{item.label}</ThemedText>
                </View>
              )
        }
      />
    </Pressable>
  );
}
