# Passkeys e sessão do DocGuard

O cadastro da conta continua com confirmação por e-mail e configuração inicial do autenticador. Uma sessão com segundo fator confirmado pode cadastrar passkeys. Para acessos posteriores, uma passkey cadastrada abre uma sessão do Auth.js com a verificação em duas etapas satisfeita. O acesso com link e autenticador ou código de recuperação continua disponível.

A implementação usa SimpleWebAuthn e exige verificação do usuário no dispositivo. A origem e o identificador da parte confiável vêm de `AUTH_URL`. O servidor armazena somente a chave pública e os dados necessários à verificação. Os desafios expiram em cinco minutos, são consumidos atomicamente e, no cadastro, são vinculados à sessão que os solicitou. O contador da credencial e a sessão de login são gravados na mesma transação.

As passkeys podem ser removidas pelo titular da conta. A remoção impede novos acessos por essa credencial. As sessões já abertas seguem a expiração e o mecanismo de saída do Auth.js.
