<?php

use Telegram\Bot\Keyboard\Keyboard;
use Telegram\Bot\Keyboard\InlineKeyboardButton;

// Settings Menu
$keyboard = Keyboard::make()
    ->row(InlineKeyboardButton::make('Profile', 'profile'), InlineKeyboardButton::make('Notifications', 'notifications'))
    ->row(InlineKeyboardButton::make('Language', 'language'))
    ->row(InlineKeyboardButton::make('Back to Main', 'main_menu'));

$telegram->sendMessage([
    'chat_id' => $chatId,
    'text' => 'Settings:',
    'reply_markup' => $keyboard
]);
