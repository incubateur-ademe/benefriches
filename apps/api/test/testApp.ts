import { HttpService } from "@nestjs/axios";
import { ConfigModule } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";

import { AppModule } from "src/app.module";
import {
  AUTH_USER_REPOSITORY_INJECTION_TOKEN,
  UserRepository,
} from "src/auth/core/gateways/UsersRepository";
import { User } from "src/auth/core/user";
import { configureServer } from "src/httpServer";
import { ConnectCrm } from "src/marketing/adapters/secondary/ConnectCrm";
import { FakeCrm } from "src/marketing/adapters/secondary/FakeCrm";
import { FakePhotovoltaicDataProvider } from "src/photovoltaic-performance/adapters/secondary/photovoltaic-data-provider/FakePhotovoltaicDataProvider";
import { PhotovoltaicGeoInfoSystemApi } from "src/photovoltaic-performance/adapters/secondary/photovoltaic-data-provider/PhotovoltaicGeoInfoSystemApi";
import { InMemoryMutabilityEvaluationQuery } from "src/sites/adapters/secondary/mutability-evaluation-query/InMemoryMutabilityEvaluationQuery";
import { MutafrichesEvaluationQuery } from "src/sites/adapters/secondary/mutability-evaluation-query/MutafrichesEvaluationQuery";

const ERROR_HTTP_SERVICE = {
  get: () => {
    throw new Error("HTTP requests are not allowed in tests");
  },
  post: () => {
    throw new Error("HTTP requests are not allowed in tests");
  },
  put: () => {
    throw new Error("HTTP requests are not allowed in tests");
  },
  delete: () => {
    throw new Error("HTTP requests are not allowed in tests");
  },
  patch: () => {
    throw new Error("HTTP requests are not allowed in tests");
  },
  request: () => {
    throw new Error("HTTP requests are not allowed in tests");
  },
};

type ProviderOverride =
  | {
      // oxlint-disable-next-line typescript/no-explicit-any
      token: any;
      // oxlint-disable-next-line typescript/no-explicit-any
      useValue: any;
    }
  | {
      // oxlint-disable-next-line typescript/no-explicit-any
      token: any;
      // oxlint-disable-next-line typescript/no-explicit-any
      useClass: any;
    };

// Config values that take precedence over .env.test. External APIs with a MOCK_* flag are faked
// through that flag rather than a provider override, so tests go through the same wiring as the
// e2e stack.
const DEFAULT_TEST_CONFIG: Record<string, string> = {
  MOCK_OFGL_API: "true",
};

type CreateTestAppInput = {
  providerOverrides?: ProviderOverride[];
  configOverrides?: Record<string, string>;
};

export async function createTestApp({
  providerOverrides,
  configOverrides,
}: CreateTestAppInput = {}) {
  const testConfig = { ...DEFAULT_TEST_CONFIG, ...configOverrides };
  const testingModule = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideModule(ConfigModule)
    .useModule(ConfigModule.forRoot({ envFilePath: ".env.test", load: [() => testConfig] }))
    .overrideProvider(HttpService)
    .useValue(ERROR_HTTP_SERVICE)
    .overrideProvider(PhotovoltaicGeoInfoSystemApi)
    .useClass(FakePhotovoltaicDataProvider)
    .overrideProvider(ConnectCrm)
    .useClass(FakeCrm)
    .overrideProvider(MutafrichesEvaluationQuery)
    .useClass(InMemoryMutabilityEvaluationQuery);

  if (providerOverrides) {
    providerOverrides.forEach((override) => {
      if ("useValue" in override) {
        testingModule.overrideProvider(override.token).useValue(override.useValue);
      } else {
        testingModule.overrideProvider(override.token).useClass(override.useClass);
      }
    });
  }

  const moduleRef = await testingModule.compile();

  const testApp = moduleRef.createNestApplication<NestExpressApplication>();
  configureServer(testApp);
  return testApp;
}

export function saveUser(app: NestExpressApplication) {
  return async (user: User) => {
    const userRepository = app.get<UserRepository>(AUTH_USER_REPOSITORY_INJECTION_TOKEN);
    await userRepository.save(user);
  };
}

export function authenticateUser(app: NestExpressApplication) {
  return async (user: User) => {
    const accessTokenService = app.get(JwtService);
    const accessToken = await accessTokenService.signAsync({
      sub: user.id,
      email: user.email,
      authProvider: "benefriches",
    });
    return { accessToken };
  };
}
