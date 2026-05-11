import { Body, Controller, Inject, Post } from "@nestjs/common";
import { Public } from "./auth.decorators";
import { AuthService } from "./auth.service";
import { loginSchema } from "./dto/login.dto";

@Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  login(@Body() body: unknown) {
    return this.auth.login(loginSchema.parse(body));
  }
}
