interface IllustrationPlaceholderProps {
  width?: string;
  height?: string;
  text?: string;
  borderColor?: string;
  textColor?: string;
  rounded?: string;
}

export default function IllustrationPlaceholder({
  width = 'w-64',
  height = 'h-64',
  text = 'Illustration Placeholder – Add Later',
  borderColor = 'border-blue-400',
  textColor = 'text-blue-500',
  rounded = 'rounded-xl',
}: IllustrationPlaceholderProps) {
  return (
    <div
      className={`${width} ${height} border-2 border-dashed ${borderColor} flex items-center justify-center text-sm ${textColor} ${rounded} bg-opacity-5`}
    >
      <p className="text-center px-4">{text}</p>
    </div>
  );
}
