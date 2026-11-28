<?php

declare(strict_types=1);

/*
 * Front controller. Every request under /api is rewritten here by .htaccess
 * (on Apache / InfinityFree) or by the PHP built-in server during local development.
 */

use App\Http\Request;
use App\Http\Router;

require __DIR__ . '/src/bootstrap.php';

$router = new Router();
(require __DIR__ . '/routes.php')($router);
$router->dispatch(Request::fromGlobals())->send();
