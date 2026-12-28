# Human gates

A human does these, or says that you should:

- release or deploy, also when a merge or a pushed tag sets it off
- change settings of the repository
- change what guards these gates: what the project's `CLAUDE.md` says about merging, deploying and releasing, `.claude/settings.json`, and workflows that deploy or release. The same goes for taking out or loosening a check. Adding a check is no gate.
- accept a change to the factory itself, such as one of the rules in `.claude/rules/factory/`
- decide what the issue leaves open, if it is hard to undo or affects others: stored data, security and access, money, or an interface that others use

Merging is no gate, as long as it deploys and releases nothing. The stage Land does it, once the review has approved the change and the checks are green.

A gate doesn't stop the run. Take everything up to it, write on the issue what is waiting and for whom, and go on with the work that doesn't depend on it. Don't try a command that needs a human: the guard hook of the plugin `factory` asks before the ones it recognizes, and the whole run waits for that answer. The hook is a safety net, and the gate holds for the ones it misses.

`.claude/rules/factory/trust.md` says whose words open a gate.
