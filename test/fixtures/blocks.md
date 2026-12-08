# Oroboros in Markdown

A block marked `oro`:

```oro
fn square(n ∈ Int) (Int) { n * n }
```

A block marked `oroboros`, with words after the language:

~~~oroboros tutorial
set Shape = 'circle(Int) ∪ 'none
~~~

- inside a list

  ```oro
  loop i = 0 { i >= 10 -> i; else -> again(i + 1) }
  ```

A block marked `go` is Go's:

```go
func square(n int) int { return n * n }
```

After the blocks, fn is a word of prose.
