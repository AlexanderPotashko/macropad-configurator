import React from 'react';
import './Button.css';

const Button = ({ 
  children, 
  onClick, 
  variant = 'secondary', 
  icon = false,
  disabled = false,
  className = '',
  ...props 
}) => {
  const classNames = [
    'button',
    icon ? 'button-icon' : `button-${variant}`,
    className
  ].filter(Boolean).join(' ');

  return (
    <button 
      className={classNames} 
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
