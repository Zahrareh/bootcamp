"""robots.txt rules with * and $ support (RFC 9309).

The standard library parser is not used because older versions match
wildcard rules literally and would allow pages the site has disallowed.
"""
import re


class Robots:
    def __init__(self, text: str, agent: str):
        groups: list[tuple[list[str], list[tuple[bool, str]], list[float]]] = []
        reading_agents = False
        for raw in text.lstrip("\ufeff").splitlines():
            field, sep, value = raw.split("#", 1)[0].partition(":")
            if not sep:
                continue
            field, value = field.strip().lower(), value.strip()
            if field == "user-agent":
                if not reading_agents:
                    groups.append(([], [], []))
                groups[-1][0].append(value.lower())
                reading_agents = True
            elif groups and field in ("allow", "disallow", "crawl-delay"):
                reading_agents = False
                if field == "crawl-delay":
                    try:
                        groups[-1][2].append(float(value))
                    except ValueError:
                        pass
                elif value:
                    groups[-1][1].append((field == "allow", value))
        chosen = [g for g in groups if agent.lower() in g[0]] or [g for g in groups if "*" in g[0]]
        self.rules = [rule for g in chosen for rule in g[1]]
        self.crawl_delay = max((d for g in chosen for d in g[2]), default=0.0)

    def allows(self, path: str) -> bool:
        """The longest matching rule wins; allow wins a tie."""
        best = (0, True)
        for allow, pattern in self.rules:
            if _matches(pattern, path):
                best = max(best, (len(pattern), allow))
        return best[1]


def _matches(pattern: str, path: str) -> bool:
    anchored = pattern.endswith("$")
    body = ".*".join(re.escape(p) for p in pattern.removesuffix("$").split("*"))
    return re.match(body + ("$" if anchored else ""), path, re.IGNORECASE) is not None
