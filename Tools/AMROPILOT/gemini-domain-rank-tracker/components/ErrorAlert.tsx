import React from 'react';

interface ErrorAlertProps {
    message: string;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({ message }) => {
    return (
        <div className="w-full p-4 bg-red-100 dark:bg-red-900/50 border border-red-400 dark:border-red-700 text-red-800 dark:text-red-300 rounded-lg text-center animate-fade-in" role="alert">
            <p className="font-bold">An Error Occurred</p>
            <p className="text-sm mt-1">{message}</p>
        </div>
    );
};