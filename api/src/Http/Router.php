<?php

declare(strict_types=1);

namespace App\Http;

/**
 * Method + path router with per-route middleware.
 *
 * A handler is callable(Request): Response.
 * A middleware is callable(Request, callable $next): Response.
 * Paths may contain {param} placeholders, available as $request->params['param'].
 */
final class Router
{
    /** @var array<int, array{method: string, pattern: string, params: string[], handler: callable, middleware: callable[]}> */
    private array $routes = [];

    /** @param callable[] $middleware */
    public function get(string $path, callable $handler, array $middleware = []): void
    {
        $this->add('GET', $path, $handler, $middleware);
    }

    /** @param callable[] $middleware */
    public function post(string $path, callable $handler, array $middleware = []): void
    {
        $this->add('POST', $path, $handler, $middleware);
    }

    /** @param callable[] $middleware */
    public function put(string $path, callable $handler, array $middleware = []): void
    {
        $this->add('PUT', $path, $handler, $middleware);
    }

    /** @param callable[] $middleware */
    public function delete(string $path, callable $handler, array $middleware = []): void
    {
        $this->add('DELETE', $path, $handler, $middleware);
    }

    /** @param callable[] $middleware */
    public function add(string $method, string $path, callable $handler, array $middleware = []): void
    {
        preg_match_all('#\{([a-zA-Z_][a-zA-Z0-9_]*)\}#', $path, $m);
        $normalised = rtrim($path, '/') ?: '/';
        $pattern = '#^' . preg_replace('#\\\\\{[a-zA-Z_][a-zA-Z0-9_]*\\\\\}#', '([^/]+)', preg_quote($normalised, '#')) . '$#';
        $this->routes[] = [
            'method' => $method,
            'pattern' => $pattern,
            'params' => $m[1],
            'handler' => $handler,
            'middleware' => $middleware,
        ];
    }

    public function dispatch(Request $request): Response
    {
        $path = rtrim($request->path, '/') ?: '/';
        $allowed = [];

        foreach ($this->routes as $route) {
            if (!preg_match($route['pattern'], $path, $matches)) {
                continue;
            }
            if ($route['method'] !== $request->method) {
                $allowed[] = $route['method'];
                continue;
            }

            $request->params = array_combine($route['params'], array_map('rawurldecode', array_slice($matches, 1))) ?: [];

            // Build the middleware onion from the inside out.
            $next = static fn (Request $r): Response => ($route['handler'])($r);
            foreach (array_reverse($route['middleware']) as $mw) {
                $inner = $next;
                $next = static fn (Request $r): Response => $mw($r, $inner);
            }

            try {
                return $next($request);
            } catch (HttpException $e) {
                return $e->toResponse();
            }
        }

        if ($allowed !== []) {
            return Response::json(['success' => false, 'message' => 'Method not allowed.'], 405, ['Allow' => implode(', ', array_unique($allowed))]);
        }
        return Response::json(['success' => false, 'message' => 'Endpoint not found.'], 404);
    }
}
