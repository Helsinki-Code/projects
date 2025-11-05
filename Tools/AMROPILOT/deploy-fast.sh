#!/bin/bash
# Fast Firebase deployment script
# Only deploys changed functions

echo "🚀 Fast Firebase Deployment"
echo ""
echo "What did you change?"
echo "1) User functions (createUserProfile, getUserProfile)"
echo "2) Article functions (generateArticle, getUserArticles)"
echo "3) Cleanup function (cleanupExpiredArticles)"
echo "4) All functions (SLOW - avoid if possible)"
echo ""
read -p "Enter choice (1-4): " choice

case $choice in
  1)
    echo "⚡ Deploying user functions..."
    firebase deploy --only functions:createUserProfile,functions:getUserProfile
    ;;
  2)
    echo "⚡ Deploying article functions..."
    firebase deploy --only functions:generateArticle,functions:getUserArticles
    ;;
  3)
    echo "⚡ Deploying cleanup function..."
    firebase deploy --only functions:cleanupExpiredArticles
    ;;
  4)
    echo "🐌 Deploying ALL functions (this will take 10-15 minutes)..."
    firebase deploy --only functions
    ;;
  *)
    echo "❌ Invalid choice"
    exit 1
    ;;
esac

echo "✅ Deployment complete!"
