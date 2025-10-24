import { useState, useEffect, forwardRef } from 'react'
import { TextField, InputAdornment, IconButton } from '@mui/material'
import { createTheme, ThemeProvider } from '@mui/material/styles'

const MUICustomTextField = forwardRef(({ 
    label, 
    type = 'text', 
    error, 
    helperText, 
    endIcon, 
    onEndIconClick,
    endIconHoverColor,
    ...props 
}, ref) => {
    const [isDarkMode, setIsDarkMode] = useState(false)

    useEffect(() => {
        // Check for dark mode
        const checkDarkMode = () => {
            const isDark = document.documentElement.classList.contains('dark')
            setIsDarkMode(isDark)
        }
        
        checkDarkMode()
        
        // Watch for dark mode changes
        const observer = new MutationObserver(checkDarkMode)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
        
        return () => {
            observer.disconnect()
        }
    }, [])

    // Create MUI theme based on dark/light mode
    const muiTheme = createTheme({
        palette: {
            mode: isDarkMode ? 'dark' : 'light',
            primary: {
                main: '#06b6d4', // cyan-500
            },
            background: {
                default: isDarkMode ? '#111827' : '#ffffff', // gray-900 : white
                paper: isDarkMode ? '#374151' : '#ffffff', // gray-700 : white
            },
            text: {
                primary: isDarkMode ? '#ffffff' : '#111827', // white : gray-900
                secondary: isDarkMode ? '#9ca3af' : '#6b7280', // gray-400 : gray-500
            },
        },
        components: {
            MuiTextField: {
                styleOverrides: {
                    root: {
                        '& .MuiOutlinedInput-root': {
                            backgroundColor: isDarkMode ? '#374151' : '#ffffff', // gray-700 : white
                            borderRadius: '12px',
                            '& fieldset': {
                                borderColor: isDarkMode ? '#4b5563' : '#d1d5db', // gray-600 : gray-300
                                borderWidth: '2px', // Made thicker
                            },
                            '&:hover fieldset': {
                                borderColor: isDarkMode ? '#6b7280' : '#9ca3af', // gray-500 : gray-400
                                borderWidth: '2px', // Made thicker
                            },
                            '&.Mui-focused fieldset': {
                                borderColor: '#06b6d4', // cyan-500
                                borderWidth: '3px', // Made even thicker when focused
                            },
                            '&.Mui-error fieldset': {
                                borderColor: isDarkMode ? '#dc2626' : '#ef4444', // red-600 : red-500
                                borderWidth: '2px', // Made thicker
                            },
                        },
                        '& .MuiInputLabel-root': {
                            color: isDarkMode ? '#9ca3af' : '#6b7280', // gray-400 : gray-500
                            '&.Mui-focused': {
                                color: '#06b6d4', // cyan-500
                            },
                            '&.Mui-error': {
                                color: isDarkMode ? '#dc2626' : '#ef4444', // red-600 : red-500
                            },
                        },
                        '& .MuiOutlinedInput-input': {
                            color: isDarkMode ? '#ffffff' : '#111827', // white : gray-900
                            padding: '14px 14px',
                            '&::placeholder': {
                                color: isDarkMode ? '#9ca3af' : '#6b7280', // gray-400 : gray-500
                                opacity: 1,
                            },
                            // Hide browser's default password eye icon
                            '&::-ms-reveal': {
                                display: 'none',
                            },
                            '&::-ms-clear': {
                                display: 'none',
                            },
                            '&::-webkit-credentials-auto-fill-button': {
                                display: 'none !important',
                            },
                            '&::-webkit-strong-password-auto-fill-button': {
                                display: 'none !important',
                            },
                        },
                        '& .MuiInputLabel-outlined': {
                            transform: 'translate(14px, 14px) scale(1)',
                            '&.MuiInputLabel-shrink': {
                                transform: 'translate(14px, -9px) scale(0.75)',
                            },
                        },
                    },
                },
            },
            MuiFormHelperText: {
                styleOverrides: {
                    root: {
                        '&.Mui-error': {
                            color: isDarkMode ? '#fca5a5' : '#dc2626', // red-300 : red-600
                        },
                    },
                },
            },
        },
    })

    return (
        <ThemeProvider theme={muiTheme}>
            <TextField
                {...props}
                ref={ref}
                fullWidth
                label={label}
                variant="outlined"
                type={type}
                error={error}
                helperText={helperText}
                inputProps={{
                    ...props.inputProps,
                }}
                InputProps={{
                    ...(endIcon && {
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconButton
                                    onClick={onEndIconClick}
                                    edge="end"
                                    sx={{ 
                                        color: isDarkMode ? '#9ca3af' : '#6b7280',
                                        '&:hover': {
                                            color: endIconHoverColor || (isDarkMode ? '#d1d5db' : '#374151')
                                        }
                                    }}
                                >
                                    {endIcon}
                                </IconButton>
                            </InputAdornment>
                        ),
                    }),
                    ...props.InputProps,
                }}
            />
        </ThemeProvider>
    )
})

// Add displayName for better debugging
MUICustomTextField.displayName = 'MUICustomTextField'

export default MUICustomTextField