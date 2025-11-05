@echo off
REM Fast Firebase deployment script
REM Only deploys changed functions

echo.
echo 🚀 Fast Firebase Deployment
echo.
echo What did you change?
echo 1) User functions (createUserProfile, getUserProfile)
echo 2) Article functions (generateArticle, getUserArticles)
echo 3) Cleanup function (cleanupExpiredArticles)
echo 4) Crawl/Keyword functions
echo 5) All functions (SLOW - avoid if possible)
echo.
set /p choice="Enter choice (1-5): "

if "%choice%"=="1" (
    echo ⚡ Deploying user functions...
    firebase deploy --only functions:createUserProfile,functions:getUserProfile
    goto :end
)

if "%choice%"=="2" (
    echo ⚡ Deploying article functions...
    firebase deploy --only functions:generateArticle,functions:getUserArticles
    goto :end
)

if "%choice%"=="3" (
    echo ⚡ Deploying cleanup function...
    firebase deploy --only functions:cleanupExpiredArticles
    goto :end
)

if "%choice%"=="4" (
    echo ⚡ Deploying crawl/keyword functions...
    firebase deploy --only functions:crawlWebsite,functions:getKeywordsByCrawl,functions:getUserKeywords
    goto :end
)

if "%choice%"=="5" (
    echo 🐌 Deploying ALL functions (this will take 10-15 minutes)...
    firebase deploy --only functions
    goto :end
)

echo ❌ Invalid choice
exit /b 1

:end
echo.
echo ✅ Deployment complete!
pause
