import { Controller, Get } from "@nestjs/common";
import { Role } from "@prisma/client";
import { Roles } from "../auth/auth.decorators";
import { PrintingService } from "./printing.service";

@Controller("printing")
export class PrintingController {
  constructor(private readonly printing: PrintingService) {}

  @Roles(Role.admin)
  @Get("devices")
  devices() {
    return this.printing.listDevices();
  }
}
