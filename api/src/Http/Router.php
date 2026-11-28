<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Small method + path router. Paths may contain {param} placeholders.
 * Expanded in Phase 1 with middleware (auth, permissions, CSRF, rate limiting).
 */
final class Router
{
    /** @var array<int, array{method: string, pattern: string, params: string[], handler: callable}> */
    private array $routes = [];

    public function get(string $path, callable $handler): void
    {
        $this->add('GET', $path, $handler);
    }

    public function post(string $path, callable $handler): void
    {
        $this->add('POST', $path, $handler);
    }

    public function add(string $method, string $path, callable $handler): void
    {
        preg_match_all('#\{([a-zA-Z_][a-zA-Z0-9_]*)\}#', $path, $m);
        $pattern = '#^' . preg_replace('#\{[a-zA-Z_][a-zA-Z0-9_]*\}#', '([^/]+)', rtrim($path, '/') ?: '/') . '$#';
        $this->routes[] = ['method' => $method, 'pattern' => $pattern, 'params' => $m[1], 'handler' => $handler];
    }

    public function dispatch(string $method, string $path): Response
    {
        $path = rtrim($path, '/') ?: '/';
        $allowed = [];

        foreach ($this->routes as $route) {
            if (!preg_match($route['pattern'], $path, $matches)) {
                continue;
            }
            if ($route['method'] !== $method) {
                $allowed[] = $route['method'];
                continue;
            }
            $args = array_combine($route['params'], array_map('rawurldecode', array_slice($matches, 1))) ?: [];
            return ($route['handler'])($args);
        }

        if ($allowed !== []) {
            return Response::json(['success' => false, 'message' => 'Method not allowed.'], 405);
        }
        return Response::json(['success' => false, 'message' => 'Endpoint not found.'], 404);
    }
}
