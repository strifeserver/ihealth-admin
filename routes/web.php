<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

// Serves the built React app (Modules/Admin/react -> public/lipat/admin). React Router handles sub-paths.
Route::get('lipat/admin/{any?}', function () {
    $index = public_path('lipat/admin/index.html');
    abort_unless(File::exists($index), 404, 'Admin not built. Run: cd Modules/Admin/react && npm run build');

    return response(File::get($index));
})->where('any', '^(?!assets/).*')->name('admin.index');
