# Rainmeter Logs

The **Rainmeter Logs** channel in the Output panel follows `Rainmeter.log` while you work. Each line keeps the type and the time written by Rainmeter:

```
NOTE (04:33:19.721) : System: Display settings changed
ERRO (04:39:21.699) MySkin\MySkin.ini: !SetOption: Skin "x" does not exist
```

| Type    | Meaning                                                              |
| ------- | -------------------------------------------------------------------- |
| `ERRO`  | A problem that affects Rainmeter or a skin.                          |
| `WARN`  | Something outside the normal behavior.                               |
| `NOTE`  | Routine messages.                                                    |
| `DBUG`  | Detailed messages. Rainmeter writes them only with Debug mode on.    |
| `FATAL` | `Rainmeter.exe` crashed (reported by RainSyntax, Windows only).      |

Use the filter box of the Output panel: `ERRO,WARN` shows only errors and warnings, `!DBUG` hides debug lines.

Rainmeter must be writing the file: in **Manage Rainmeter > Log**, use *Log file > Start logging*.
